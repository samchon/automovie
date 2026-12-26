import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import { tellAt } from "../finding-placing/tellAt";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import { comparedFrames } from "../least-work/comparedFrames";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { basesAt } from "../root-carrying/basesAt";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { weighUnknowns } from "../target-solving/weighUnknowns";
import type { IMovedFrame } from "./IMovedFrame";
import { movedAt } from "./movedAt";
import { openForRaise } from "./openForRaise";
import { wantedFrames } from "./wantedFrames";

/**
 * Lead the frames of a step to where additions want them, over a movement that has settled.
 *
 * An addition ranks behind every wish and behind the way of the mass. So everything else is settled
 * without it, and what it changes is laid over that as a layer of its own, which neither the mass nor
 * a round of the step ever reads.
 *
 * It is sampled: the pose is found once where the additions bend, and between two of these seconds or at a
 * moment of the staging only where the joined poses miss. Nothing is searched again. What is held stays where it is, and what this leaves of an
 * addition is played and told.
 *
 * @param step Number of the step. An addition belongs to the one that works on a body which may move
 *   for it. In a later one its frame is asked for again from the movement as it is then.
 */
export function raiseFrames(
  timed: ITimed,
  movement: IMovement,
  step: number,
): IMovement {
  const { staging, reads, schedule: { seconds }, passes } = timed;
  const { stretches } = timed.steps[step]!;
  const own: ReadonlySet<number> = new Set(stretches.map(({ body }) => body));
  const asked: IMovement["added"]["frames"] = movement.added.frames.filter(
    ({ addition, target }: IMovement["added"]["frames"][number]): boolean => {
      const [, frame]: ReturnType<typeof comparedFrames> = comparedFrames(staging.statements[addition]!, { target });
      return ownersOfFrame(frame).some((body: number): boolean => own.has(body)) &&
        reads.statements[addition]!.may.some(({ body }: IAutoMovieResolvedPart.IUnknown): boolean => own.has(body));
    },
  );
  if (asked.length === 0) return movement;
  const tell = (answer: IAutoMovieStagingResult<unknown, unknown>): void =>
    findingsOf(answer).forEach(tellAt(passes, ["bodies", stretches[0]!.body]));

  // What an earlier step has raised is no part of the place from which an addition counts.
  const below: IAutoMovieStagingResult<IMovement> =
    movement.raised.length === 0
      ? { success: true, value: movement }
      : playMovement(timed, { ...movement, raised: [] });
  if (!below.success) {
    tell(below);
    return movement;
  }
  const { pieces } = below.value;
  const frames: readonly IMovedFrame[] = wantedFrames(timed, {
    pieces,
    added: { ...movement.added, frames: asked },
  });
  if (frames.length === 0) return movement;

  const groups: readonly IGroup[] = groupFrames(frames);
  const raised: IAutoMovieStagingResult<
    readonly IAutoMovieResolvedPieces[],
    readonly IAutoMovieResolvedPieces[]
  > = locateFindings(
    staging,
    staging.statements,
    AutoMovieKinematicsMotionAddition.raise({
      staging,
      seconds,
      pieces,
      parts: groups.map(partOf),
      held: groups.flatMap(({ opened }) => opened.held),
    }),
  );
  findingsOf(raised).forEach((finding) => passes.tell(finding));
  const start: IMovement = {
    ...movement,
    moved: [
      ...movement.moved.filter((one) => !frames.some((other) => sharesTarget(one, other))),
      ...frames,
    ],
  };
  const layers: readonly IAutoMovieResolvedPieces[] = raised.value ?? [];
  if (layers.length === 0) return start;
  const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...start,
    raised: [...start.raised, ...layers],
  });
  if (played.success) return played.value;
  tell(played);
  return start;

  /** A shared body or a held relation between two targets needs one pose. */
  function groupFrames(all: readonly IMovedFrame[]): readonly IGroup[] {
    const found: IGroup[] = [];
    for (const frame of all) {
      let group: IGroup | null = openGroup([frame]);
      while (group !== null) {
        const now: IGroup = group;
        const other: number = found.findIndex(({ opened }) =>
          opened.part.unknowns.some(({ body }) =>
            now.opened.part.unknowns.some((one) => one.body === body),
          ) || opened.part.statements.some((one: number): boolean => now.opened.part.statements.includes(one)),
        );
        if (other === -1) {
          found.push(now);
          break;
        }
        group = openGroup([...found.splice(other, 1)[0]!.frames, ...now.frames]);
      }
    }
    return found;
  }

  /** Find what may move for some frames, or `null` where no body of the step exists in their time. */
  function openGroup(group: readonly IMovedFrame[]): IGroup | null {
    const additions: ReadonlySet<number> = new Set(
      group.flatMap(({ targets }) => targets.map(({ statement }) => statement)),
    );
    const bodies: ReadonlySet<number> = new Set(
      [...additions].flatMap((one) => reads.statements[one]!.may.map(({ body }) => body)),
    );
    const lives = stretches.filter(({ body }) => bodies.has(body));
    const interval: IAutoMovieMotionInterval = {
      start: Math.max(
        Math.min(...group.map((one) => one.interval.start)),
        Math.min(...lives.map(({ from }) => seconds[from]!)),
      ),
      end: Math.min(
        Math.max(...group.map((one) => one.interval.end)),
        Math.max(...lives.map(({ to }) => seconds[to]!)),
      ),
    };
    return interval.end < interval.start
      ? null
      : { frames: group, interval, opened: openForRaise(timed, pieces, additions, own, interval) };
  }

  function partOf(
    { frames: group, interval, opened: { part } }: IGroup,
  ): AutoMovieKinematicsMotionAddition.IRaisedPart {
    const bends: readonly number[] = secondsWithin(
      interval,
      group.flatMap((one) => one.seconds),
    );
    const own: ReadonlySet<number> = new Set(group.flatMap(({ targets }) => targets.flatMap(({ move, turn }) => [...move.times, ...turn.times])));
    const middles: readonly number[] = bends.slice(1).map((second, index) => (bends[index]! + second) / 2);
    return {
      interval,
      part,
      costs: weighUnknowns({
        staging,
        part,
        stated: () => true,
        bases: basesAt(staging, seconds, (interval.start + interval.end) / 2),
        ...(timed.weights && { weights: timed.weights }),
      }).costs,
      keys: bends.filter((second) => own.has(second)),
      // A moment of the staging can belong to an act that touches none of these bodies.
      looks: [...bends.filter((second) => !own.has(second)), ...middles],
      ramp: Math.min(
        ...group.flatMap(({ targets }) => targets).flatMap(({ statement: number }) => {
          const { statement } = staging.statements[number]!;
          return statement.type === "addition" ? [statement.ramp] : [];
        }),
      ),
      moved: (second, side) => movedAt(group, second, side),
    };
  }
}

/** Frames that are led together. */
interface IGroup {
  readonly frames: readonly IMovedFrame[];

  /** Their time, as far as the step works on their bodies. */
  readonly interval: IAutoMovieMotionInterval;

  /** What may move for them. */
  readonly opened: ReturnType<typeof openForRaise>;
}

function sharesTarget(a: IMovedFrame, b: IMovedFrame): boolean {
  return a.targets.some((one) =>
    b.targets.some(
      (other) => other.statement === one.statement && other.target === one.target,
    ),
  );
}
