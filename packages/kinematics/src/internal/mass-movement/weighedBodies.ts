import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { massGroup } from "../frame-reading/massGroup";
import { firstLaid } from "../least-work/firstLaid";
import type { IMovementSource } from "./IMovementSource";
import { listCarriers } from "./listCarriers";

/**
 * List the bodies whose links are weighed to place some frames during a phase, ascending.
 *
 * A common mass counts the named bodies and all that they carry. What stays from a moment is carried
 * as in the phase of that moment, and what has a delay as in every phase that it reads back into. So
 * the list belongs to the phase and not to one of its seconds.
 *
 * @param moving Add only bodies read on the current clock to this set of motion dependencies.
 */
export function weighedBodies(
  source: IMovementSource,
  frames: readonly IAutoMovieResolvedFrame[],
  moving: Set<number>,
): readonly number[] {
  const { schedule } = source;
  const found: Set<number> = new Set();
  const carriers: Map<number, readonly AutoMovieKinematicsFrameReading.IRelation[]> = new Map();
  const carriersOf = (phase: number): readonly AutoMovieKinematicsFrameReading.IRelation[] => {
    let known = carriers.get(phase);
    if (known === undefined) {
      known = phase === source.phase && source.carriers
        ? source.carriers()
        : source.carriersAt?.(phase) ?? listCarriers({ ...source, phase });
      carriers.set(phase, known);
    }
    return known;
  };
  const phasesDuring = ({ start, end }: IAutoMovieMotionInterval): readonly number[] => {
    const met: readonly number[] = schedule.phases.flatMap(({ interval }, phase) =>
      interval.start <= end && start <= interval.end ? [phase] : [],
    );
    // Outside of all phases a frame is carried as in the first one.
    return met.length > 0 ? met : [0];
  };
  const visit = (
    frame: IAutoMovieResolvedFrame,
    interval: IAutoMovieMotionInterval,
    phases: readonly number[],
  ): void => {
    if (frame.type !== "derived") return;
    if (frame.rule.type === "mass")
      for (const phase of phases)
        for (const body of massGroup(carriersOf(phase), frame.bodies)) {
          found.add(body);
          if (interval === schedule.phases[source.phase]!.interval) moving.add(body);
        }
    let there: IAutoMovieMotionInterval = interval;
    if (frame.rule.type === "held") {
      const at: number = schedule.seconds[frame.moment]!;
      there = { start: at, end: at };
    } else if (frame.rule.type === "delayed") {
      const firstOf = source.firstOf ?? firstLaid(source.pieces);
      there = {
        start: delayedSecond(frame, interval.start, "right", -Infinity, firstOf).second,
        end: delayedSecond(frame, interval.end, "left", -Infinity, firstOf).second,
      };
    }
    for (const one of frame.of)
      visit(one, there, there === interval ? phases : phasesDuring(there));
  };
  const { interval } = schedule.phases[source.phase]!;
  for (const frame of frames) visit(frame, interval, [source.phase]);
  return [...found].sort((a, b) => a - b);
}
