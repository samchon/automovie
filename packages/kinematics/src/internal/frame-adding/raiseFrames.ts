import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import { tellAt } from "../finding-placing/tellAt";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { requestedInstants } from "../leg-solving/requestedInstants";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { basesAt } from "../root-carrying/basesAt";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { weighUnknowns } from "../target-solving/weighUnknowns";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovedSource } from "./IMovedSource";
import { boundMoved } from "./boundMoved";
import { movedAt } from "./movedAt";
import { openForRaise } from "./openForRaise";
import { stepsToRaise } from "./stepsToRaise";
import { wantedFrames } from "./wantedFrames";

/**
 * Lead the frames of a step to where additions want them, over a movement that has settled.
 *
 * An addition ranks behind every wish and behind the way of the mass. So everything else is settled
 * without it, and what it changes is laid over that as a layer of its own, which neither the mass nor
 * a round of the step ever reads.
 *
 * It is sampled: the pose is found once where the additions bend, and at a moment of the staging or between
 * two of these seconds only where the joined poses miss. Nothing is searched again. What is held stays where it is, and what this leaves of an
 * addition is played and told.
 *
 * @param step Number of the step. An addition belongs to the one that works on a body which may move
 *   for it, or to the last one that works on what is held to its frame all along. In a later one its frame is
 *   asked for again from the movement as it is then.
 */
export function raiseFrames(
  timed: ITimed,
  movement: IMovement,
  step: number,
): IMovement {
  const { staging, reads, schedule: { seconds }, passes } = timed;
  if (movement.added.frames.length === 0) return movement;
  const raises: ReturnType<typeof stepsToRaise> = stepsToRaise(timed, movement.pieces, movement.added.frames).filter(
    ({ steps }) => steps.at(-1) === step,
  );
  if (raises.length === 0) return movement;
  const tell = (answer: IAutoMovieStagingResult<unknown, unknown>): void =>
    findingsOf(answer).forEach(
      tellAt(passes, ["bodies", timed.steps[step]!.stretches[0]!.body]),
    );

  // What an earlier step has raised is no part of the place from which an addition counts.
  const below: IAutoMovieStagingResult<IMovement> =
    movement.raised.length === 0 || isDisjointFromRaised(timed, movement, raises)
      ? { success: true, value: movement }
      : playMovement(timed, { ...movement, raised: [] });
  if (!below.success) {
    tell(below);
    return movement;
  }
  const { pieces } = below.value;
  // Source readers belong to this correction only. Neither a retained
  // layer nor a playback object keeps a reference to the host passes.
  const sources = new Map<IMovedFrame, IMovedSource>();
  const frames: readonly IMovedFrame[] = wantedFrames(timed, {
    pieces,
    added: {
      ...movement.added,
      frames: movement.added.frames.filter((one) =>
        raises.some(({ frame }) => frame === one),
      ),
    },
  }, sources);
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
        group =
          openGroup([...found.splice(other, 1)[0]!.frames, ...now.frames]);
      }
    }
    return found;
  }

  /** Find what may move for some frames, or `null` where no body of their steps exists in their time. */
  function openGroup(group: readonly IMovedFrame[]): IGroup | null {
    const additions: ReadonlySet<number> = new Set(
      group.flatMap(({ targets }) => targets.map(({ statement }) => statement)),
    );
    const bodies: ReadonlySet<number> = new Set(
      [...additions].flatMap((one) =>
        reads.statements[one]!.may.map(({ body }) => body),
      ),
    );
    const stretches: readonly AutoMovieKinematicsStretchOrder.IStretch[] = [
      ...new Set(raises.flatMap(({ frame, steps }) =>
        group.some(({ targets }) => targets.some((one) => one.statement === frame.addition && one.target === frame.target))
          ? steps
          : [])),
    ].flatMap((one) => timed.steps[one]!.stretches);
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
      : {
          frames: group,
          interval,
          opened: openForRaise(
            timed,
            pieces,
            additions,
            new Set(stretches.map(({ body }) => body)),
            interval,
          ),
        };
  }

  function partOf(
    { frames: group, interval, opened: { part } }: IGroup,
  ): AutoMovieKinematicsMotionAddition.IRaisedPart {
    const bends: readonly number[] = secondsWithin(
      interval,
      group.flatMap((one) => one.seconds),
    );
    const own: ReadonlySet<number> = new Set(
      group.flatMap(({ targets }) =>
        targets.flatMap(({ move, turn }) => [...move.times, ...turn.times]),
      ),
    );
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
      looks: bends.filter((second) => !own.has(second)),
      instants: requestedInstants(passes),
      ramp: Math.min(
        ...group.flatMap(({ targets }) => targets).flatMap((
          { statement: number },
        ) => {
          const { statement } = staging.statements[number]!;
          return statement.type === "addition" ? [statement.ramp] : [];
        }),
      ),
      moved: (second, side) => movedAt(group, second, side, sources),
      bounds: boundMoved(group, sources),
    };
  }
}

/** Frames that are led together. */
interface IGroup {
  readonly frames: readonly IMovedFrame[];

  /** Their time, as far as their steps work on their bodies. */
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

/**
 * Whether earlier raised layers live in a disconnected body component from the bodies
 * touched by the current step's raises, so stripping `movement.raised` cannot change
 * any piece that `wantedFrames` or `openForRaise` will read.
 */
function isDisjointFromRaised(
  timed: ITimed,
  movement: IMovement,
  raises: ReturnType<typeof stepsToRaise>,
): boolean {
  if (timed.rolling.layers.length > 0) return false;
  const bodyCount: number = timed.staging.bodies.length;
  const raised: Uint8Array = new Uint8Array(bodyCount);
  const queue: number[] = [];
  for (const { body } of movement.raised) {
    if (body >= 0 && body < bodyCount && raised[body] === 0) {
      raised[body] = 1;
      queue.push(body);
    }
  }
  if (queue.length === 0) return true;
  const needed: Uint8Array = new Uint8Array(bodyCount);
  for (const { frame: { addition }, steps } of raises) {
    for (const s of steps)
      for (const { body } of timed.steps[s]!.stretches)
        if (body >= 0 && body < bodyCount) needed[body] = 1;
    const stmt = timed.staging.statements[addition]!;
    for (const frame of stmt.frames)
      for (const body of bodiesRead(timed.staging, frame))
        if (body >= 0 && body < bodyCount) needed[body] = 1;
    for (const body of stmt.bodies)
      if (body >= 0 && body < bodyCount) needed[body] = 1;
  }
  for (const body of queue) if (needed[body] === 1) return false;

  const adj: number[][] = Array.from({ length: bodyCount }, (): number[] => []);
  const connect = (a: number, b: number): void => {
    if (a < 0 || b < 0 || a >= bodyCount || b >= bodyCount || a === b) return;
    adj[a]!.push(b);
    adj[b]!.push(a);
  };
  const group: number[] = [];
  for (let s: number = 0; s < timed.staging.statements.length; ++s) {
    const resolved = timed.staging.statements[s]!;
    if (resolved.statement.type === "addition") continue;
    group.length = 0;
    const read = timed.reads.statements[s]!;
    for (const { body } of read.may) group.push(body);
    for (const body of read.reads) group.push(body);
    for (const body of read.changes) group.push(body);
    for (const body of resolved.bodies) group.push(body);
    for (const frame of resolved.frames)
      for (const body of bodiesRead(timed.staging, frame)) group.push(body);
    if (group.length > 1) {
      const first: number = group[0]!;
      for (let i: number = 1; i < group.length; ++i) connect(first, group[i]!);
    }
  }
  for (const { body, holder } of movement.pieces)
    if (holder >= 0) connect(body, holder);

  for (let head: number = 0; head < queue.length; ++head) {
    for (const next of adj[queue[head]!]!) {
      if (raised[next] === 1) continue;
      if (needed[next] === 1) return false;
      raised[next] = 1;
      queue.push(next);
    }
  }
  return true;
}
