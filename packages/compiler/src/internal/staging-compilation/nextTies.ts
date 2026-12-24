import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ILeg } from "./ILeg";
import type { IPasses } from "./IPasses";
import type { ITieChange } from "./ITieChange";
import type { ITimed } from "./ITimed";
import { coordinatesAt } from "./coordinatesAt";
import { missesOf } from "./missesOf";
import { stagingFinding } from "./stagingFinding";

type ITieState = AutoMovieGeometryRigRoomOperations.ITieState;

/**
 * Find where the ties of each body engage, let go or turn back next in the finished movement.
 *
 * What a tie holds can itself be what its condition reads. Then it lets go at once, holds again at
 * once, and so on without end. So ties that come back to the states before two times in a row, each
 * within the time of one look at the movement, stay as they are from there on, and that is told.
 *
 * @param props Those of `nextDecision`. The rigs of `staging` are the declared ones.
 */
export function nextTies({ staging, timed, motion, leg, finished }: {
  readonly staging: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">;
  readonly timed: Pick<ITimed, "schedule">;
  readonly motion: () => IAutoMovieStagedMotion | null;
  readonly leg: Pick<ILeg, "second" | "ties">;
  readonly finished: Float64Array;
}): INextTies {
  const { seconds } = timed.schedule;
  const { tolerance } = staging.staging;
  const changes: ITieChange[] = [];
  const findings: INextTies["findings"][number][] = [];
  if (leg.ties === undefined) return { changes, findings };
  for (const [number, { id, rig, from, to }] of staging.bodies.entries()) {
    const states: readonly ITieState[] | undefined = leg.ties.states.get(id);
    if (states === undefined) continue;
    const own: readonly ITieChange[] = leg.ties.changes.filter(
      ({ body }) => body === id,
    );
    if (own.at(-1)?.stays) continue;
    const start: number = Math.max(leg.second, seconds[from]!);
    const end: number = Math.min(seconds[to]!, finished[number]!);
    if (!(start < end)) continue;
    const written: IAutoMovieStagedMotion | null = motion();
    if (written === null) continue;
    const next: AutoMovieGeometryRigRoomOperations.INextTieChange | null =
      AutoMovieGeometryRigRoomOperations.nextTieChange(
        rig,
        states,
        (second) =>
          coordinatesAt(
            written,
            number,
            second,
            second < end ? "right" : "left",
          ),
        { start, end },
        missesOf(rig, tolerance),
        tolerance.time,
      );
    if (next === null || next.second >= seconds[to]!) continue;

    const [before, last]: readonly (ITieChange | undefined)[] = [
      own.at(-2),
      own.at(-1),
    ];
    const stays: boolean =
      before !== undefined &&
      last !== undefined &&
      last.second - before.second <= LOOK &&
      next.second - last.second <= LOOK &&
      before.states.every(
        ({ engaged }, index) => engaged === next.states[index]!.engaged,
      );
    changes.push({ body: id, second: next.second, states: next.states, stays });
    if (stays)
      findings.push({
        second: next.second,
        finding: stagingFinding({
          kind: "undecided",
          segments: ["bodies", number, "rig"],
          value: [before!.second, next.second],
          expected: "Couplings whose condition does not end by what they hold",
          reason: `Couplings of "${id}" engage and let go again and again at ${before!.second} s and at ${next.second} s, because they move what their condition reads. They stay as they are from there on.`,
          fix: "Let their condition read a coordinate that they do not move, or leave a gap between the ranges in which they engage and let go.",
        }),
      });
  }
  return { changes, findings };
}

/** The next change of the ties of each body. */
interface INextTies {
  readonly changes: readonly ITieChange[];

  /** What is told of them, each with its second. */
  readonly findings: readonly {
    readonly finding: IPasses.IFinding;
    readonly second: number;
  }[];
}

/** Seconds between two looks at a movement, a frame of a film with thirty. Nobody sees a tie that changes faster. */
const LOOK: number = 1 / 30;
