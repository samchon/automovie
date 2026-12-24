import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { sameValue } from "../motion-measuring/sameValue";
import { viewPieces } from "../motion-measuring/viewPieces";
import type { IAddedCurve } from "./IAddedCurve";
import type { IAddedFrame } from "./IAddedFrame";
import type { ITaken } from "./ITaken";
import { askedTime } from "./askedTime";
import { takenFrames } from "./takenFrames";
import { takenValues } from "./takenValues";

type Added = AutoMovieKinematicsMotionAddition.IAdded;

/** What is known of the share of an addition that was taken away. */
interface IRemoved {
  /** The greatest share, from 0 to 1, or `null` when it could not be found. */
  readonly removed: number | null;

  /** What is missing for it, or `null`. */
  readonly missing: string | null;
}

/**
 * Find for every addition of a staging which part of it the corrections took away.
 *
 * Each addition is laid once more, alone, over the motion before the corrections, and what it
 * changes there is its curve. The most that was taken is divided by the greatest size and not by
 * the size at that second, so a small correction where a wave passes 0 is a small share.
 *
 * @returns The answers by number of the statement.
 */
export function reportRemoved(context: IMeasureContext): ReadonlyMap<number, IRemoved> {
  const { laid, motion, schedule, staging } = context;
  const answers: Map<number, IRemoved> = new Map();
  const numbers: readonly number[] = staging.statements.flatMap(({ statement }, number) => (statement.type === "addition" ? [number] : []));
  const open = (number: number, missing: string): void => {
    answers.set(number, { removed: null, missing });
  };
  if (laid === null) {
    for (const number of numbers) open(number, "motion before the corrections");
    return answers;
  }

  const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, laid);
  const curves: Map<string, IAddedCurve[]> = new Map();
  const frames: IAddedFrame[][] = [];
  for (const number of numbers) {
    const added: IAutoMovieStagingResult<Added, Added> = AutoMovieKinematicsMotionAddition.add({
      staging, schedule, pieces, additions: Int32Array.of(number), follows: [], tolerance: staging.staging.tolerance,
    });
    const [assumed] = added.warnings?.filter(({ kind }) => kind === "missing") ?? [];
    if (assumed !== undefined) {
      open(number, assumed.expected);
      continue;
    }
    if (!added.success) {
      open(number, added.errors[0]?.expected ?? "AutoMovieKinematicsMotionAddition.add");
      continue;
    }
    for (const one of listCurves(number, pieces, added.value)) {
      const key: string = `${one.body} ${one.coordinate}`;
      curves.set(key, [...(curves.get(key) ?? []), one]);
    }
    for (const one of listFrames(staging.statements[number]!, number, added.value)) {
      const same: IAddedFrame[] | undefined = frames.find(([first]) => sameValue(first!.frame, one.frame) && sameValue(first!.seen, one.seen));
      if (same) same.push(one);
      else frames.push([one]);
    }
  }
  // What one addition takes of a correction depends on every other one at the same place.
  const unknown: readonly number[] = [...answers.keys()];
  for (const number of numbers)
    if (!answers.has(number) && unknown.some((other) => meet(staging.statements[number]!, staging.statements[other]!)))
      open(number, "size of another addition on the same coordinate or frame");

  const taken: ITaken[] = [...curves.values()].flatMap((parts) => takenValues(motion, laid, parts));
  for (const parts of frames) {
    const during: IAutoMovieMotionInterval | null = joinIntervals(context, parts);
    const found: readonly ITaken[] | string = during === null ? [] : takenFrames(context, laid, parts, during);
    if (typeof found !== "string") taken.push(...found);
    else for (const { addition } of parts) if (!answers.has(addition)) open(addition, found);
  }
  for (const number of numbers)
    if (!answers.has(number))
      answers.set(number, {
        removed: taken.reduce((most, one) => (one.addition === number && one.size > 0 ? Math.max(most, one.taken / one.size) : most), 0),
        missing: null,
      });
  return answers;
}

/** The coordinates that an addition changed. A coordinate that it leaves keeps the curve that was handed on. */
function listCurves(addition: number, before: readonly IAutoMovieResolvedPieces[], { pieces }: Added): readonly IAddedCurve[] {
  return pieces.flatMap(({ body, coordinates, interval }) => {
    const own: IAutoMovieResolvedPieces = before.find((one) => one.body === body && one.interval === interval)!;
    return coordinates.flatMap((curve, coordinate) =>
      curve === null || curve === own.coordinates[coordinate] ? [] : [{ addition, body, coordinate, interval, curve }]);
  });
}

function listFrames(resolved: IAutoMovieResolvedStatement, addition: number, { frames }: Added): readonly IAddedFrame[] {
  if (resolved.statement.type !== "addition") return [];
  const walk: StatementWalk = new StatementWalk(resolved);
  const found: IAddedFrame[] = [];
  for (const [target, { type }] of resolved.statement.on.entries()) {
    if (type !== "frame") continue;
    const [frame, seen] = [walk.frame(), walk.frame()];
    for (const { move, turn } of frames.filter((one) => one.target === target)) found.push({ addition, frame, seen, move, turn });
  }
  return found;
}

/** Whether two additions name one coordinate or one frame. */
function meet(a: IAutoMovieResolvedStatement, b: IAutoMovieResolvedStatement): boolean {
  return (
    a.coordinates.some((one) => b.coordinates.some((other) => one.body === other.body && one.coordinates.some((coordinate) => other.coordinates.includes(coordinate)))) ||
    a.frames.some((one) => b.frames.some((other) => sameValue(one, other)))
  );
}

/** From the first begin to the last end of some additions, or `null` when none of them happens. */
function joinIntervals(context: IMeasureContext, parts: readonly IAddedFrame[]): IAutoMovieMotionInterval | null {
  const times: readonly IAutoMovieMotionInterval[] = parts.flatMap(({ addition }) => {
    const time = askedTime(context, context.staging.statements[addition]!);
    return typeof time === "string" ? [] : [time.interval];
  });
  if (times.length === 0) return null;
  return { start: Math.min(...times.map(({ start }) => start)), end: Math.max(...times.map(({ end }) => end)) };
}
