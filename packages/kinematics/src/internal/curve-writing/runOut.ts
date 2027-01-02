import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { findLed } from "../mass-leading/findLed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { nextReadOf } from "../schedule-setting/nextReadOf";
import { nextSecond } from "../schedule-setting/nextSecond";
import { brakeCurve } from "./brakeCurve";
import { chainCurves } from "./chainCurves";
import { fadeCurve } from "./fadeCurve";
import { standCurve } from "./standCurve";

/**
 * Let what was solved before a leg run out behind its begin.
 *
 * A finished correction ends at the second with a value and a rate, and what the leg states begins
 * without it. So it runs out until something reads the body again, and what is solved there finds
 * nothing of it.
 *
 * A root that nothing gives a place from there on brakes and stays where it has come to, its
 * correction with it. One that rolls goes on as it rolls, and only its correction stays. One that its
 * mass leads sets off from the place that is played, and one whose holder changes gets its place from
 * there, so neither needs anything here.
 *
 * @param finished The finished movement in the numbers of the leg.
 * @param bodies Numbers of the bodies that begin in it.
 * @param below The resumed coordinates with additions, before corrections.
 * @param parts Contributions to coordinates in the new plan.
 * @returns Further corrections, each from the second on.
 */
export function runOut(
  timed: ITimed,
  { corrections, raised, pieces }: Pick<IMovement, "corrections" | "raised" | "pieces">,
  bodies: ReadonlySet<number>,
  second: number,
  below: readonly IAutoMovieResolvedPieces[],
  parts: IMovement["added"]["parts"],
): readonly IMovement.ICorrection[] {
  const { staging, reads, schedule } = timed;
  let sections: readonly IRootSection[] | undefined;
  let roots: Map<number, IRootSection> | undefined;
  let led: ReadonlySet<number> | undefined;
  let rolling: ReadonlySet<number> | undefined;
  const added: IMovement.ICorrection[] = [];
  if (bodies.size === 0) return added;
  // The first piece on each side owns the cut. Corrections add in play order.
  const prefix = new Map<number, IAutoMovieResolvedPieces>();
  for (const piece of pieces) {
    if (piece.interval.end !== second) continue;
    const { body } = piece;
    if (!bodies.has(body) || prefix.has(body)) continue;
    prefix.set(body, piece);
    if (prefix.size === bodies.size) break;
  }
  if (prefix.size === 0) return added;
  const bases = new Map<number, IAutoMovieResolvedPieces>();
  for (const piece of below) {
    const { body } = piece;
    if (!prefix.has(body) || bases.has(body)) continue;
    bases.set(body, piece);
    if (bases.size === prefix.size) break;
  }
  const ending = new Map<number, IAutoMovieResolvedPieces[]>();
  for (const group of [corrections, raised])
    for (const piece of group) {
      const { body, interval } = piece;
      if (interval.end !== second || !prefix.has(body)) continue;
      const earlier = ending.get(body);
      if (earlier) earlier.push(piece);
      else ending.set(body, [piece]);
    }
  // A decision can move a key onto the cut even when the addition continues.
  // Compare the two incoming sums then, so a new term starting on the right
  // keeps its own jump. A cancelled term hands over to the sum without it.
  const handoffs = new Map<number, Map<number, "left" | "right">>();
  for (const { statement, body, coordinate, curve } of parts) {
    if (!prefix.has(body)) continue;
    const { cuts, from, to, statement: rule } = staging.statements[statement]!;
    const end = schedule.seconds[to]!;
    const stopped = end === second && cuts.some((cut) => schedule.seconds[cut] === second);
    if (!stopped && !(rule.type === "addition" &&
        schedule.seconds[from]! < second && second < end &&
        curve.times[0]! < second && cuts.every((cut) => second < schedule.seconds[cut]!)))
      continue;
    let axes = handoffs.get(body);
    if (!axes) handoffs.set(body, axes = new Map());
    // The played difference already includes every layer on this axis.
    if (stopped || !axes.has(coordinate)) axes.set(coordinate, stopped ? "right" : "left");
  }
  const active = (times: readonly IMovement.ILed[]): ReadonlySet<number> => {
    const found = new Set<number>();
    for (const { body, interval } of times)
      if (prefix.has(body) && interval.start <= second && second < interval.end)
        found.add(body);
    return found;
  };
  for (const body of bodies) {
    const { id, rig, to } = staging.bodies[body]!;
    const end: number = schedule.seconds[to]!;
    const last: IAutoMovieResolvedPieces | undefined = prefix.get(body);
    // One that begins at the second or behind it has nothing that could run out.
    if (last === undefined || end <= second) continue;
    const ended: readonly IAutoMovieResolvedPieces[] = ending.get(body) ?? [];
    const until: number = nextReadOf(
      { staging, reads, schedule },
      body,
      second,
      end,
    );
    const none: readonly null[] = rig.coordinates.map(() => null);

    // A range stop can change both the value and speed inside a solved piece.
    // Only the difference between the played left side and the new base runs out.
    const resumed = bases.get(body);
    const axes = handoffs.get(body);
    const joints: readonly (IAutoMovieStagedCurve | null)[] = rig.coordinates.map((
      _,
      coordinate,
    ) => {
      const side = ended.some((one) => one.coordinates[coordinate] !== null)
        ? "right" : axes?.get(coordinate);
      if (side === undefined) return null;
      const before: IMoving = jointAt(last, coordinate, second, "left");
      if (resumed !== undefined) {
        const after: IMoving = jointAt(resumed, coordinate, second, side);
        before.values[0]! -= after.values[0]!;
        before.rates[0]! -= after.rates[0]!;
      }
      const fade = fadeCurve("scalar", before, second, until);
      const base = resumed?.coordinates[coordinate];
      if (!fade || !base || side !== "right") return fade;
      const limits = coordinateLimits(id, rig, coordinate);
      if (!limits.acceleration) return fade;
      return fadeAfterBrake(base, fade, limits.acceleration.limit.value,
        limits.speed?.limit.value ?? Infinity, rig.coordinates[coordinate]!);
    });
    if (joints.some((one) => one !== null))
      added.push({
        body, interval: { start: second, end: until }, holder: last.holder, place: null, attitude: null,
        fadeFrom: second,
        coordinates: joints, still: new Float64Array(rig.coordinates.length),
      });

    if (last.place === null || last.attitude === null) continue;
    if (!roots) {
      sections = rootSections(timed, true);
      roots = new Map();
      for (const one of sections)
        if (
          prefix.has(one.body) &&
          !roots.has(one.body) &&
          one.interval.start <= second &&
          second < one.interval.end
        )
          roots.set(one.body, one);
    }
    const section: IRootSection | undefined = roots.get(body);
    if (section === undefined || section.holder !== last.holder) continue;
    const { end: over } = section.interval;
    if (section.by === "rest") {
      led ??= active(findLed(timed, sections!));
      if (led.has(body)) continue;
      rolling ??= active(timed.rolling.led);
      const rolls: boolean = rolling.has(body);
      const [place, attitude] = (["place", "attitude"] as const).map(
        (kind): IAutoMovieStagedCurve => {
          const { values } = sumOf(
            kind === "place" ? 3 : 4,
            ended.map((one) => one[kind]),
            second,
          );
          if (rolls)
            return standCurve(kind, values, { start: second, end: over });
          const braked: IAutoMovieStagedCurve | null = brakeCurve({
            curve: last[kind]!,
            second,
            from: values,
            until: over,
            soon: nextSecond(schedule, second),
            sharpest: null,
          });
          if (braked === null)
            return standCurve(kind, values, { start: second, end: over });
          const at: number = braked.times[1]!;
          const rest: Float64Array = new Float64Array(values.length);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(
            braked,
            at,
            "left",
            rest,
          );
          return at < over
            ? chainCurves([
                braked,
                standCurve(kind, rest, { start: at, end: over }),
              ])
            : braked;
        },
      ) as [IAutoMovieStagedCurve, IAutoMovieStagedCurve];
      if (
        [place, attitude].every(({ coefficients }) => coefficients.every((
        one,
      ) => one === 0))
      )
        continue;
      added.push({
        body,
        interval: { start: second, end: over },
        holder: last.holder,
        place,
        attitude,
        coordinates: none,
        still: new Float64Array(none.length),
      });
      continue;
    }
    const gone: number = Math.min(until, over);
    const place: IAutoMovieStagedCurve | null = fadeCurve(
      "place",
      sumOf(
        3,
        ended.map((one) => one.place),
        second,
      ),
      second,
      gone,
    );
    const attitude: IAutoMovieStagedCurve | null = fadeCurve(
      "attitude",
      sumOf(
        4,
        ended.map((one) => one.attitude),
        second,
      ),
      second,
      gone,
    );
    if (place === null && attitude === null) continue;
    const interval = { start: second, end: gone };
    added.push({
      body,
      interval,
      holder: last.holder,
      coordinates: none,
      still: new Float64Array(none.length),
      place: place ?? standCurve("place", [0, 0, 0], interval),
      attitude: attitude ?? standCurve("attitude", [0, 0, 0, 0], interval),
    });
  }
  return added;
}

/**
 * A resumed joint can already be braking at its acceleration limit.
 * Keep the correction's incoming rate through that brake if fading it
 * immediately would exceed the limit. Finish on the original clock.
 */
function fadeAfterBrake(
  base: IAutoMovieStagedCurve,
  fade: IAutoMovieStagedCurve,
  limit: number,
  speed: number,
  { least, most }: { readonly least: number; readonly most: number },
): IAutoMovieStagedCurve {
  const start = fade.times[0]!;
  const end = fade.times[1]!;
  const { times, coefficients: c } = base;
  const { piece, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right");
  const stop = times[piece + 1]!;
  if (outside || base.repeats || times[piece] !== start || !(start < stop && stop < end) ||
      piece + 2 >= times.length || times[piece + 2]! < end) return fade;
  const at = 4 * piece;
  // Only a brake followed by rest. A subsequent movement owns its own rates.
  if (c[at + 5] !== 0 || c[at + 6] !== 0 || c[at + 7] !== 0) return fade;
  const h = stop - start;
  const a = 2 * c[at + 2]!;
  const b = a + 6 * h * c[at + 3]!;
  if (a * c[at + 1]! >= 0 || b * c[at + 1]! > 0) return fade;
  const value = fade.coefficients[0]!;
  const rate = fade.coefficients[1]!;
  const extra = 2 * fade.coefficients[2]!;
  const peak = Math.max(Math.abs(a + extra), Math.abs(b + extra + 6 * h * fade.coefficients[3]!));
  if (peak <= limit || peak <= Math.max(Math.abs(a), Math.abs(b))) return fade;
  const offset = value + h * rate;
  const tail = fadeCurve("scalar", { values: Float64Array.of(offset), rates: Float64Array.of(rate) }, stop, end);
  if (!tail) return fade;
  const length = end - stop;
  const first = 2 * tail.coefficients[2]!;
  const last = first + 6 * length * tail.coefficients[3]!;
  // Bezier control values and derivative controls bound both pieces.
  const begin = c[at]! + value;
  const incoming = c[at + 1]! + rate;
  const rest = c[at + 4]!;
  const reach = rest + offset;
  const brakingEnd = AutoMovieGeometryCubicPieceOperations.cubicValue(c, at, h) + offset;
  const outgoing = AutoMovieGeometryCubicPieceOperations.cubicRate(c, at, h) + rate;
  const positions = [
    begin, begin + incoming * h / 3, brakingEnd - outgoing * h / 3, brakingEnd,
    reach, reach + rate * length / 3, rest,
  ];
  if (Math.max(Math.abs(first), Math.abs(last)) > limit ||
      Math.max(Math.abs(incoming), Math.abs(incoming + a * h / 2), Math.abs(outgoing),
        Math.abs(rate), Math.abs(rate + first * length / 2)) > speed ||
      Math.min(...positions) < least || Math.max(...positions) > most) return fade;
  return chainCurves([{
    kind: "scalar", width: 1, times: Float64Array.of(start, stop),
    coefficients: Float64Array.of(value, rate, 0, 0),
  }, tail]);
}

/** Numbers with their rates. */
interface IMoving {
  readonly values: Float64Array;
  readonly rates: Float64Array;
}

/** Read a joint on one side of a decision, including a constant held without a curve. */
function jointAt(
  piece: IAutoMovieResolvedPieces,
  coordinate: number,
  second: number,
  side: "left" | "right",
): IMoving {
  const curve: IAutoMovieStagedCurve | null = piece.coordinates[coordinate]!;
  const values: Float64Array = Float64Array.of(piece.still[coordinate]!);
  const rates: Float64Array = new Float64Array(1);
  if (curve !== null)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, 0);
  return { values, rates };
}

/** What some corrections add together at the second at which they end. */
function sumOf(
  width: number,
  curves: readonly (IAutoMovieStagedCurve | null)[],
  second: number,
): IMoving {
  const [values, rates]: readonly [Float64Array, Float64Array] = [
    new Float64Array(width),
    new Float64Array(width),
  ];
  const [value, rate]: readonly [Float64Array, Float64Array] = [
    new Float64Array(width),
    new Float64Array(width),
  ];
  for (const curve of curves) {
    if (curve === null) continue;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      "left",
      value,
      rate,
      0,
    );
    for (let c: number = 0; c < width; ++c) {
      values[c]! += value[c]!;
      rates[c]! += rate[c]!;
    }
  }
  return { values, rates };
}
