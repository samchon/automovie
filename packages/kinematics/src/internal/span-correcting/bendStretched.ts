import { AutoMovieGeometryPchip64 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { statementInterval } from "../schedule-setting/statementInterval";
import { nameSecond } from "../staging-opening/nameSecond";
import { solveSecond } from "../target-solving/solveSecond";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * Give a stretched chain the rate at which it bends towards the known seconds beside it.
 *
 * The ends of a stretched chain come nearer with the square of its bend, so no slope at that second
 * tells how fast it has to bend, and the solve of its rates lets the place go. The seconds beside it
 * tell it. Those are the solved ones and the borders of the span, where the movement is that below. Rates
 * that a row still holds stay as that row wants them.
 *
 * Inside a hold that goes on nothing happens that could change a rate at once, so one rate serves both sides.
 * It is that of a monotone cubic through the three values, which is 0 where the chain only touches its full
 * length. At the first and the last second of a hold, and where the rates of both sides were found apart, each
 * side takes that of the parabola through both values that has the rate of the other second there. Where that
 * would first bend to the other side, or both seconds have the same stretched pose, it has no rate. A rate that
 * moves no value by more than a joint may pass its range stays.
 *
 * @param knots All solved seconds of the span.
 */
export function bendStretched(
  timed: ITimed,
  { pieces, locks }: Pick<IMovement, "pieces" | "locks">,
  { interval, unknowns }: Pick<IAutoMovieResolvedSpan, "interval" | "unknowns">,
  knots: readonly ISolvedKnot[],
): IAutoMovieStagingResult<readonly ISolvedKnot[]> {
  const { passes, reads, staging, schedule: { seconds } } = timed;
  if (knots.every(({ yields }) => yields === undefined)) return { success: true, value: knots };
  const begins: IAutoMovieStagingResult<IKnown | undefined> = knownAt(interval.start, "right", knots[0]!.second);
  if (!begins.success) return begins;
  const ends: IAutoMovieStagingResult<IKnown | undefined> = knownAt(interval.end, "left", knots.at(-1)!.second);
  if (!ends.success) return ends;
  const bent: ISolvedKnot[] = [];
  for (const [index, knot] of knots.entries()) {
    const others = { left: knots[index - 1] ?? begins.value, right: knots[index + 1] ?? ends.value };
    const [left, right] = (["left", "right"] as const).map((side) => heldToward(knot, others[side], side)) as [IHeld, IHeld];
    const isOne = (body: number, coordinate: number): boolean =>
      knot.before === undefined && left.get(body)?.has(coordinate) === true && right.get(body)?.has(coordinate) === true;
    if ([...right].every(([body, own]) => [...own.keys()].every((one) => isOne(body, one))) &&
      [...left].every(([body, own]) => [...own.keys()].every((one) => isOne(body, one)))) {
      const both: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rate(knot, knot.pose, "both", rowsOf(right, left));
      if (!both.success) return both;
      bent.push(both.value === null ? knot : { ...knot, pose: both.value });
      continue;
    }
    const goes: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rate(knot, knot.pose, "right", rowsOf(right, null));
    if (!goes.success) return goes;
    const comes: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rate(knot, knot.before ?? knot.pose, "left", rowsOf(left, null));
    if (!comes.success) return comes;
    bent.push(goes.value === null && comes.value === null
      ? knot
      : { ...knot, pose: goes.value ?? knot.pose, before: comes.value ?? knot.before ?? knot.pose });
  }
  return { success: true, value: bent };

  /** The movement below at a border of the span, where nothing is solved. */
  function knownAt(second: number, side: AutoMovieCompilerSide, solved: number): IAutoMovieStagingResult<IKnown | undefined> {
    if (second === solved) return { success: true, value: undefined };
    const bodies: readonly number[] = unknowns.map(({ body }) => body).filter((body) => {
      const { from, to } = staging.bodies[body]!;
      return seconds[from]! <= second && second <= seconds[to]!;
    });
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({ passes, staging, pieces, bodies, second, side });
    return pose.success ? { success: true, value: { second, pose: pose.value } } : pose;
  }

  /** How the coordinates of a place that was let go come to the second beside it, while it is held there as well. */
  function heldToward(knot: ISolvedKnot, other: IKnown | undefined, side: AutoMovieCompilerSide): IHeld {
    const held: Map<number, Map<number, IToward>> = new Map();
    if (other === undefined || knot.yields === undefined) return held;
    const { second } = knot;
    const here: IAutoMovieResolvedPose = side === "right" ? knot.pose : (knot.before ?? knot.pose);
    const there: IAutoMovieResolvedPose = side === "right" ? (other.before ?? other.pose) : other.pose;
    for (const statement of knot.yields) {
      const { start, end } = statementInterval(staging, seconds, statement);
      if (!countsOnSide(timed, statement, second, side) || other.second < start || end < other.second) continue;
      for (const { body, coordinates } of reads.statements[statement]!.may) {
        const now: IAutoMovieResolvedPose.IBody | undefined = here.bodies.find((one) => one.body === body);
        const next: IAutoMovieResolvedPose.IBody | undefined = there.bodies.find((one) => one.body === body);
        const open: Int32Array | undefined = unknowns.find((one) => one.body === body)?.coordinates;
        if (!now?.rates || !next?.rates || open === undefined) continue;
        const own: Map<number, IToward> = held.get(body) ?? new Map<number, IToward>();
        for (const coordinate of coordinates) {
          if (!open.includes(coordinate)) continue;
          const time: number = other.second - second;
          own.set(coordinate, { time, mean: (next.values[coordinate]! - now.values[coordinate]!) / time, end: next.rates[coordinate]! });
        }
        if (own.size > 0) held.set(body, own);
      }
    }
    return held;
  }

  /** The pose with other rates of some coordinates, or `null` where all of them stay. */
  function rate(
    knot: ISolvedKnot,
    pose: IAutoMovieResolvedPose,
    side: AutoMovieCompilerSide | "both",
    rows: readonly IBend[],
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose | null> {
    const { second } = knot;
    let isBent: boolean = false;
    const near: IAutoMovieResolvedPose = {
      bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
        const own: readonly IBend[] = rows.filter(({ body }) => body === one.body);
        if (own.length === 0 || one.rates === null) return one;
        const { rig } = staging.bodies[one.body]!;
        const rates: Float64Array = one.rates.slice();
        for (const { coordinate, rate: next, time } of own) {
          // A cubic that leaves with another rate is off by at most 4/27 of what that rate goes in its time.
          const off: number = (4 / 27) * Math.abs((next - rates[coordinate]!) * time);
          if (off <= AutoMovieKinematicsCoordinateTolerance.allowance({ rig, coordinate, tolerance: staging.staging.tolerance })) continue;
          rates[coordinate] = next;
          isBent = true;
        }
        return { ...one, rates };
      }),
    };
    if (!isBent) return { success: true, value: null };
    const rated: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      unit: `${staging.staging.id}/${nameSecond(timed, second)}/bend/${side}`,
      second, pieces, open: unknowns, near, stated: () => true, solved: knots, rated: side,
      ...(locks === undefined ? {} : { locks }),
    });
    return rated.success ? { success: true, value: rated.value.pose } : rated;
  }
}

/** The rates by the seconds beside, by both of them where `before` names the ways to the earlier one. */
function rowsOf(held: IHeld, before: IHeld | null): readonly IBend[] {
  return [...held].flatMap(([body, own]) => [...own].map(([coordinate, { time, mean, end }]): IBend => {
    const other: IToward | undefined = before?.get(body)?.get(coordinate);
    if (other !== undefined)
      return {
        body, coordinate, time: Math.max(-other.time, time),
        rate: AutoMovieGeometryPchip64.fromSecants([-other.time, time], [other.mean, mean])[1]!,
      };
    const parabola: number = 2 * mean - end;
    return { body, coordinate, time: Math.abs(time), rate: parabola * mean > 0 ? parabola : 0 };
  }));
}

/** A second whose pose is known. */
type IKnown = Pick<ISolvedKnot, "second" | "pose" | "before">;

/** How coordinates of each body come to another second, by their numbers. */
type IHeld = ReadonlyMap<number, ReadonlyMap<number, IToward>>;

/** The way of one coordinate to another second. */
interface IToward {
  /** Seconds until then, less than 0 for an earlier one. */
  readonly time: number;

  /** Its mean rate on that way. */
  readonly mean: number;

  /** Its rate at the other second. */
  readonly end: number;
}

/** The rate that one coordinate takes. */
interface IBend {
  readonly body: number;
  readonly coordinate: number;
  readonly rate: number;

  /** Seconds of the longer way beside it. */
  readonly time: number;
}
