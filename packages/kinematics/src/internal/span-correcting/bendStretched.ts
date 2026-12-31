import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPchip64,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { holdOf } from "../contact-resting/holdOf";
import { activeAt } from "../frame-moving/activeAt";
import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { nameSecond } from "../staging-opening/nameSecond";
import { solveSecond } from "../target-solving/solveSecond";
import type { ISolvedKnot } from "./ISolvedKnot";
import { correctionRoots } from "./correctionRoots";
import { solvedPrefix } from "./solvedPrefix";

/**
 * Give a stretched chain the rate at which it bends towards the known seconds beside it.
 *
 * The ends of a stretched chain come nearer with the square of its bend, so no slope at that second
 * tells how fast it has to bend, and the solve of its rates lets the place go. The seconds beside it
 * tell it. Those are the solved ones and the borders of the span, where the movement is that below. Rates
 * that a row still holds stay as that row wants them. A weaker statement on the same coordinate holds none, because
 * the place goes before it at every other second too, as a foot that stands goes before the key of its knee.
 *
 * Inside a hold that goes on nothing happens that could change a rate at once, so one rate serves both sides.
 * It is that of a monotone cubic through the three values, which is 0 where the chain only touches its full
 * length. Where only one of the seconds beside it lies in the hold, and for each side by itself at the first and
 * the last second of a hold and where the rates of both sides were found apart, it follows from the value and
 * the rate of the other second and from how fast the ends already come nearer, as `leaveStraight` tells. Where that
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
  permission: ReturnType<typeof correctionRoots> = correctionRoots(timed, unknowns),
  plan?: ReturnType<typeof prepareSolvePlan>,
): IAutoMovieStagingResult<readonly ISolvedKnot[]> {
  const { passes, reads, staging, schedule: { seconds } } = timed;
  if (knots.every(({ yields }) => yields === undefined))
    return { success: true, value: knots };
  const begins: IAutoMovieStagingResult<IKnown | undefined> = knownAt(
    interval.start,
    "right",
    knots[0]!.second,
  );
  if (!begins.success) return begins;
  const ends: IAutoMovieStagingResult<IKnown | undefined> = knownAt(
    interval.end,
    "left",
    knots.at(-1)!.second,
  );
  if (!ends.success) return ends;
  // Both sides of every stretched limb read the same original knots.
  // A distant kept frame may precede either neighbour and uses the first
  // knot at its own second, even if a later knot there has a new rate.
  const prefix = solvedPrefix(knots);
  const framePieces = findPieces.reader(pieces);
  const bent: ISolvedKnot[] = [];
  for (const [index, knot] of knots.entries()) {
    const others = {
      left: knots[index - 1] ?? begins.value,
      right: knots[index + 1] ?? ends.value,
    };
    const left: IAutoMovieStagingResult<IHeld> = heldToward(knot, others.left, "left");
    if (!left.success) return left;
    const right: IAutoMovieStagingResult<IHeld> = heldToward(knot, others.right, "right");
    if (!right.success) return right;
    const [towardLeft, towardRight] = [rowsOf(left.value, null), rowsOf(right.value, null)];
    const isKnown = (
      rows: readonly IBend[],
      { body, coordinate }: IBend,
    ): boolean =>
      rows.some((one) => one.body === body && one.coordinate === coordinate);
    const isOne = (row: IBend): boolean => knot.before === undefined &&
      ((isKnown(towardLeft, row) &&
        isKnown(towardRight, row)) ||
        goesOn(knot, row.body, row.coordinate));
    const shared: readonly IBend[] = [
      ...rowsOf(right.value, left.value).filter(isOne),
      ...towardLeft.filter((row) => isOne(row) && !isKnown(towardRight, row)),
    ];
    const [ownLeft, ownRight] = [towardLeft, towardRight].map((rows) =>
      rows.filter((row) => !isOne(row)),
    ) as [IBend[], IBend[]];
    if (ownLeft.length === 0 && ownRight.length === 0) {
      const both: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rate(
        knot,
        knot.pose,
        "both",
        shared,
        [others.left, others.right],
      );
      if (!both.success) return both;
      bent.push(both.value === null ? knot : { ...knot, pose: both.value });
      continue;
    }
    const goes: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rate(
      knot,
      knot.pose,
      "right",
      [...shared, ...ownRight],
      [others.right],
    );
    if (!goes.success) return goes;
    const comes: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = rate(
      knot,
      knot.before ?? knot.pose,
      "left",
      [...shared, ...ownLeft],
      [others.left],
    );
    if (!comes.success) return comes;
    bent.push(
      goes.value === null && comes.value === null
        ? knot
        : {
            ...knot,
            pose: goes.value ?? knot.pose,
            before: comes.value ?? knot.before ?? knot.pose,
          },
    );
  }
  return { success: true, value: bent };

  /** Whether a place that was let go holds a coordinate just before a second and just behind it. */
  function goesOn(
    { second, yields = new Int32Array(0) }: ISolvedKnot,
    body: number,
    coordinate: number,
  ): boolean {
    return yields.some((statement) =>
      countsOnSide(timed, statement, second, "left") && countsOnSide(timed, statement, second, "right") &&
      reads.statements[statement]!.may.some((one) => one.body === body && one.coordinates.includes(coordinate)));
  }

  /** The movement below at a border of the span, where nothing is solved. */
  function knownAt(
    second: number,
    side: AutoMovieCompilerSide,
    solved: number,
  ): IAutoMovieStagingResult<IKnown | undefined> {
    if (second === solved) return { success: true, value: undefined };
    const bodies: readonly number[] = unknowns.map(({ body }) => body).filter(
      (body) => {
        const { from, to } = staging.bodies[body]!;
        return seconds[from]! <= second && second <= seconds[to]!;
      },
    );
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
    return pose.success
      ? { success: true, value: { second, pose: pose.value } }
      : pose;
  }

  /** How the coordinates of a place that was let go come to the second beside it, while it is held there as well. */
  function heldToward(
    knot: ISolvedKnot,
    other: IKnown | undefined,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IHeld> {
    const held: Map<number, Map<number, IToward>> = new Map();
    if (other === undefined || knot.yields === undefined) return { success: true, value: held };
    const { second } = knot;
    const here: IAutoMovieResolvedPose = side === "right"
      ? knot.pose
      : (knot.before ?? knot.pose);
    const there: IAutoMovieResolvedPose = side === "right"
      ? (other.before ?? other.pose)
      : other.pose;
    const allowed = permission.open(unknowns, second, other.second);
    for (const statement of knot.yields) {
      const { start, end } = statementInterval(staging, seconds, statement);
      if (
        !countsOnSide(timed, statement, second, side) ||
        other.second < start ||
        end < other.second
      )
        continue;
      const closing: IAutoMovieStagingResult<number> = closingOf(statement, second, side, here, there, other.second - second);
      if (!closing.success) return closing;
      for (const { body, coordinates } of reads.statements[statement]!.may) {
        const now:IAutoMovieResolvedPose.IBody | undefined = here.bodies.find(
          (one) => one.body === body,
        );
        const next: IAutoMovieResolvedPose.IBody | undefined = there.bodies.find(
          (one) => one.body === body,
        );
        const open: Int32Array | undefined = allowed.find(
          (one) => one.body === body,
        )?.coordinates;
        if (!now?.rates || !next?.rates || open === undefined) continue;
        const own: Map<number, IToward> = held.get(body) ??
          new Map<number, IToward>();
        for (const coordinate of coordinates) {
          if (!open.includes(coordinate)) continue;
          const time: number = other.second - second;
          own.set(coordinate, {
            time,
            mean: (next.values[coordinate]! - now.values[coordinate]!) / time,
            end: next.rates[coordinate]!,
            closing: closing.value,
          });
        }
        if (own.size > 0) held.set(body, own);
      }
    }
    return { success: true, value: held };
  }

  /**
   * How fast the ends of a stretched chain come nearer at its second, in parts of their mean rate until another one.
   *
   * No joint of the chain moves its end that way, so what the relation misses of its speed is that rate. How
   * far the end comes that way by the joints of the other second alone is what they come nearer until then.
   */
  function closingOf(
    statement: number,
    second: number,
    side: AutoMovieCompilerSide,
    here: IAutoMovieResolvedPose,
    there: IAutoMovieResolvedPose,
    time: number,
  ): IAutoMovieStagingResult<number> {
    const { statement: stated, frames } = staging.statements[statement]!;
    if (stated.type !== "relation" || stated.meet !== "frames")
      return { success: true, value: 0 };
    const { may } = reads.statements[statement]!;
    const bent: IAutoMovieResolvedPose = {
      bodies: here.bodies.map((one): IAutoMovieResolvedPose.IBody => {
        const next: IAutoMovieResolvedPose.IBody | undefined = there.bodies.find(({ body }) => body === one.body);
        if (next === undefined) return one;
        const values: Float64Array = one.values.slice();
        for (const { body, coordinates } of may)
          if (body === one.body)
            for (const coordinate of coordinates) values[coordinate] = next.values[coordinate]!;
        return { ...one, values };
      }),
    };
    const places: ReturnType<typeof relativeMotion>["place"][] = [];
    for (const pose of [here, bent]) {
      const placed = frameMotion(timed, pieces, frames.slice(0, 2), second, side, undefined, pose);
      if (!placed.success) return placed;
      const [a, b] = placed.value;
      if (!a?.velocity || !b?.velocity) return { success: true, value: 0 };
      places.push(relativeMotion({ at: a.at, velocity: a.velocity }, { at: b.at, velocity: b.velocity }).place);
    }
    const hold: ReturnType<typeof holdOf> = holdOf(staging, statement);
    const [now, then] = places as [typeof places[number], typeof places[number]];
    let missed: number = 0;
    let comes: number = 0;
    for (const [index, name] of (["x", "y", "z"] as const).entries()) {
      const direction: (typeof hold)[typeof name] = hold[name];
      if (direction !== undefined && direction.type !== "held" && direction.type !== "kept") continue;
      const speed: number = now.rates[index]!;
      missed += speed * speed;
      comes -= speed * (then.values[index]! - now.values[index]!);
    }
    const goes: number = missed * time;
    return {
      success: true,
      value: goes * comes <= 0 ? 0 : Math.min(CLOSING, goes / comes),
    };
  }

  /** The pose with other rates of some coordinates, or `null` where all of them stay. */
  function rate(
    knot: ISolvedKnot,
    pose: IAutoMovieResolvedPose,
    side: AutoMovieCompilerSide | "both",
    rows: readonly IBend[],
    neighbours: readonly (IKnown | undefined)[],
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
          if (
            off <= AutoMovieKinematicsCoordinateTolerance.allowance({ rig, coordinate, tolerance: staging.staging.tolerance })
          )
            continue;
          rates[coordinate] = next;
          isBent = true;
        }
        return { ...one, rates };
      }),
    };
    if (!isBent) return { success: true, value: null };
    const rated: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      unit: `${staging.staging.id}/${nameSecond(timed, second)}/bend/${side}`,
      second,
      pieces,
      ...(plan && { plan }),
      open: permission.open(unknowns, second),
      near,
      stated: () => true,
      ...prefix,
      rated: side,
      silent: weakerOn(knot, rows),
      ...(locks === undefined ? {} : { locks }),
    });
    if (!rated.success) return rated;
    // A stretched-limb bend is optional. A singular contact or steep neighbour
    // return can push a Hermite span outside its joint stops where the original
    // coupled answer stayed inside. Keep the original answer in that case.
    if (breaksStop(second, pose, rated.value.pose, neighbours, rows))
      return { success: true, value: null };
    return { success: true, value: rated.value.pose };
  }

  /** Compare the actual Hermite ranges and rate limits on every adjacent span against the joint limits. */
  function breaksStop(
    second: number,
    original: IAutoMovieResolvedPose,
    candidate: IAutoMovieResolvedPose,
    neighbours: readonly (IKnown | undefined)[],
    rows: readonly IBend[],
  ): boolean {
    const coefficients: Float64Array = new Float64Array(4);
    const pieceBuf: Float64Array = new Float64Array(4);
    const diffBuf: Float64Array = new Float64Array(4);
    for (const neighbour of neighbours) {
      if (neighbour === undefined) continue;
      const dt: number = neighbour.second - second;
      if (dt === 0) continue;
      const other: IAutoMovieResolvedPose = dt > 0 ? (neighbour.before ?? neighbour.pose) : neighbour.pose;
      const start: number = Math.min(second, neighbour.second);
      const end: number = Math.max(second, neighbour.second);
      const duration: number = end - start;
      for (const { body, coordinate } of rows) {
        const here = original.bodies.find((one) => one.body === body);
        const next = candidate.bodies.find((one) => one.body === body);
        const there = other.bodies.find((one) => one.body === body);
        if (!here?.rates || !next?.rates || !there?.rates) continue;
        const q: number = here.values[coordinate]!;
        const old: number = here.rates[coordinate]!;
        const v: number = next.rates[coordinate]!;
        const { id, rig } = staging.bodies[body]!;
        const { least, most, by } = rig.coordinates[coordinate]!;
        if (old === v || next.values[coordinate] !== q || by !== null) continue;
        const { speed: speedLimit, acceleration: accelLimit } = coordinateLimits(
          id,
          rig,
          coordinate,
        );
        const maxSpeed: number = speedLimit?.limit.value ?? Infinity;
        const maxAccel: number = accelLimit?.limit.value ?? Infinity;
        const hasRateLimit: boolean = maxSpeed < Infinity || maxAccel < Infinity;
        const p: number = there.values[coordinate]!;
        const u: number = there.rates[coordinate]!;
        const base = framePieces(body, start, "right");
        if (!base || framePieces(body, end, "left") !== base) continue;
        const curve = base.coordinates[coordinate];
        let firstPiece: number = -1;
        let lastPiece: number = -1;
        if (curve) {
          if (curve.repeats) continue;
          const first = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, start, "right");
          const last = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, end, "left");
          if (first.outside || last.outside) continue;
          firstPiece = first.piece;
          lastPiece = last.piece;
        }
        const singlePiece: boolean = !curve || firstPiece === lastPiece;
        // All four Bernstein control points lie inside [least, most] iff the
        // convex hull guarantees the single Hermite cubic stays within the stops.
        if (singlePiece && !hasRateLimit) {
          const c1: number = q + (dt * v) / 3;
          const c2: number = p - (dt * u) / 3;
          if (
            least <= q && q <= most &&
            least <= p && p <= most &&
            least <= c1 && c1 <= most &&
            least <= c2 && c2 <= most
          )
            continue;
        }
        const tolerance: number = AutoMovieKinematicsCoordinateTolerance.allowance({
          rig, coordinate, tolerance: staging.staging.tolerance,
        });
        const low: number = least - tolerance;
        const high: number = most + tolerance;
        const measure = (
          speed: number,
        ): { readonly inRange: boolean; readonly rateExcess: number } => {
          const qStart: number = dt > 0 ? q : p;
          const vStart: number = dt > 0 ? speed : u;
          const qEnd: number = dt > 0 ? p : q;
          const vEnd: number = dt > 0 ? u : speed;
          let inRange: boolean = true;
          let rateExcess: number = 0;
          const checkPiece = (buf: Float64Array, span: number): void => {
            if (inRange) {
              const range = AutoMovieGeometryCubicPieceOperations.cubicRange(buf, 0, 0, span);
              if (range.least < low || range.greatest > high) inRange = false;
            }
            if (maxSpeed < Infinity) {
              const rates = AutoMovieGeometryCubicPieceOperations.cubicRange(buf, 0, 0, span, 1);
              const peakSpeed: number = Math.max(-rates.least, rates.greatest);
              if (peakSpeed > maxSpeed * WITHIN)
                rateExcess = Math.max(rateExcess, (peakSpeed - maxSpeed) / maxSpeed);
            }
            if (maxAccel < Infinity) {
              const peakAccel: number = Math.max(
                Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(buf, 0, 0)),
                Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(buf, 0, span)),
              );
              if (peakAccel > maxAccel * WITHIN)
                rateExcess = Math.max(rateExcess, (peakAccel - maxAccel) / maxAccel);
            }
          };
          if (singlePiece) {
            AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, duration, qStart, vStart, qEnd, vEnd);
            checkPiece(coefficients, duration);
            return { inRange, rateExcess };
          }
          const baseCurve = curve!;
          const startOff: number = start - baseCurve.times[firstPiece]!;
          const endOff: number = end - baseCurve.times[lastPiece]!;
          const baseStartQ: number = AutoMovieGeometryCubicPieceOperations.cubicValue(baseCurve.coefficients, 4 * firstPiece, startOff);
          const baseStartV: number = AutoMovieGeometryCubicPieceOperations.cubicRate(baseCurve.coefficients, 4 * firstPiece, startOff);
          const baseEndQ: number = AutoMovieGeometryCubicPieceOperations.cubicValue(baseCurve.coefficients, 4 * lastPiece, endOff);
          const baseEndV: number = AutoMovieGeometryCubicPieceOperations.cubicRate(baseCurve.coefficients, 4 * lastPiece, endOff);
          AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
            coefficients,
            0,
            duration,
            qStart - baseStartQ,
            vStart - baseStartV,
            qEnd - baseEndQ,
            vEnd - baseEndV,
          );
          for (let index: number = firstPiece; index <= lastPiece; ++index) {
            const subStart: number = Math.max(start, baseCurve.times[index]!);
            const subEnd: number = Math.min(end, baseCurve.times[index + 1]!);
            if (subEnd <= subStart) continue;
            AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
              pieceBuf,
              0,
              baseCurve.coefficients,
              4 * index,
              subStart - baseCurve.times[index]!,
            );
            AutoMovieGeometryCubicPieceOperations.restartCubicPiece(diffBuf, 0, coefficients, 0, subStart - start);
            for (let k: number = 0; k < 4; ++k)
              pieceBuf[k] = pieceBuf[k]! + diffBuf[k]!;
            checkPiece(pieceBuf, subEnd - subStart);
          }
          return { inRange, rateExcess };
        };
        const candidateCheck = measure(v);
        if (!candidateCheck.inRange || candidateCheck.rateExcess > 0) {
          const originalCheck = measure(old);
          if (!candidateCheck.inRange && originalCheck.inRange) return true;
          if (candidateCheck.rateExcess > originalCheck.rateExcess) return true;
        }
      }
    }
    return false;
  }

  /** Statements on bent coordinates that are weaker than a place which has let one of them go. */
  function weakerOn(
    { second, yields = new Int32Array(0) }: ISolvedKnot,
    rows: readonly IBend[],
  ): ReadonlySet<number> {
    const rankOf = (statement: number): number => staging.statements[statement]!.rank ??
      Infinity;
    const readsOne = (
      statement: number,
      { body, coordinate }: IBend,
    ): boolean =>
      reads.statements[statement]!.may.some(
        (one) => one.body === body && one.coordinates.includes(coordinate),
      );
    return new Set(activeAt(staging, seconds, second).filter((statement) => !yields.includes(statement) && rows.some((
      row,
    ) =>
      readsOne(statement, row) && yields.some((one) => rankOf(one) < rankOf(statement) && readsOne(one, row)))));
  }
}

/** The rates by the seconds beside, by both of them where `before` names the ways to the earlier one. */
function rowsOf(held: IHeld, before: IHeld | null): readonly IBend[] {
  return [...held].flatMap(([body, own]) => [...own].map((
    [coordinate, { time, mean, end, closing }],
  ): IBend => {
    const other: IToward | undefined = before?.get(body)?.get(coordinate);
    if (other !== undefined)
      return {
        body, coordinate, time: Math.max(-other.time, time),
        rate: AutoMovieGeometryPchip64.fromSecants([-other.time, time], [other.mean, mean])[1]!,
      };
    return { body, coordinate, time: Math.abs(time), rate: mean === 0 ? 0 : mean * leaveStraight(end / mean, closing) };
  }));
}

/**
 * The rate with which a bend sets out from the straight chain, in parts of its mean rate.
 *
 * The ends of the chain come nearer with the square of its bend, so that square goes as evenly as they do.
 * With `s` from 0 to 1 it is the cubic that is 0 and rises by `closing` at the one end, and is 1 and
 * rises by twice `end` at the other. Where the ends already come nearer at the straight chain, the bend sets
 * out as steeply as a root, which no cubic does. The one whose rate this is meets the root of that square at a
 * third of the way, and its own square then strays by about a twentieth of the way of the ends at most.
 * Where the square would first fall below 0 there is no such rate.
 *
 * @param end Rate of the bend at the other second, in parts of the mean rate.
 * @param closing Rate at which the ends come nearer at the straight chain, in parts of its mean until the other second.
 */
function leaveStraight(end: number, closing: number): number {
  const third: number = (4 * closing + 7 - 4 * end) / 27;
  return third <= 0 ? 0 : Math.max(0, (27 * Math.sqrt(third) - 7 + 2 * end) / 4);
}

/** Greatest `closing` whose square only rises to a value that it reaches at rest. A greater one comes of ends that turn about each other. */
const CLOSING: number = 3;

/** Rounding slack on speed and acceleration checks, matching countPassed. */
const WITHIN: number = 1 + AutoMovieGeometryMath.pow(2, -30);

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

  /** Rate at which the ends of its chain already come nearer, in parts of their mean rate on that way. */
  readonly closing: number;
}

/** The rate that one coordinate takes. */
interface IBend {
  readonly body: number;
  readonly coordinate: number;
  readonly rate: number;

  /** Seconds of the longer way beside it. */
  readonly time: number;
}
