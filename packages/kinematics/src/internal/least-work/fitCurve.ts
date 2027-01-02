import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { PROOF_LIMITS } from "../curve-writing/PROOF_LIMITS";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { ICurveKnot } from "./ICurveKnot";
import type { IFitProof } from "./IFitProof";
import { SHORTER } from "./SHORTER";
import { chainCurves } from "./chainCurves";
import { curveVariation } from "./curveVariation";
import { knotCurve } from "./knotCurve";
import { lengthOf } from "./lengthOf";
import { readKnot } from "./readKnot";

/** Which part of the tolerance a piece may miss by. The other half is left to whoever adds to the curve. */
const SHARE: number = 1 / 2;

/**
 * Share of the shortest piece below which nothing more is read for a proof.
 *
 * Reading adds no piece. Beside a corner the bound falls only with the distance of two readings, and just
 * the two parts that meet there are read on, so this takes a few readings for each corner.
 */
const CLOSEST: number = 1 / 64;

/**
 * Write a movement that is no cubic as cubics, or say where it has none.
 *
 * Each piece has the value and the rate of the movement at both ends. It is halved where it
 * misses the movement by more than half the tolerance. No equation is solved, and the miss falls
 * with the fourth power of the length.
 *
 * Without a proof the miss is known at both quarters and the middle alone. With one it holds at every
 * second. A piece that a bound of its fourth rate covers is written unread. Any other is read at the
 * same places, and further between them until each part between two readings is covered. So a proof
 * can cost readings, and it adds a piece only where the movement leaves one by more than it may.
 *
 * Between two readings that lie `d` apart the miss is a cubic through both misses and their rates,
 * which adds at most `4/27 d` times both rates, and a rest of at most `d^4 / 384` times the fourth
 * rate. Beside a corner it adds at most `d / 2` times the first rates of the movement and of the piece.
 *
 * Where no part that begins at a second has a bound, the later half of the time is asked, so what follows an
 * unsettled begin is proved. A time without any bound costs no reading beyond the three places.
 *
 * Where the proof bounds a piece itself, only the ends of pieces are read. A piece whose bound is too great is
 * halved, down to the shortest one, which is compared at single seconds as without a proof.
 *
 * @param read Gives the movement at a second, or says what is missing. The four numbers of an
 * attitude may come with either sign.
 * @param seconds Both ends and the seconds between them at which the movement has a knot, rising.
 * @param shortest Seconds below which no piece is halved any more.
 * @param proof Bounds the movement between two readings. A piece that stays without a proof is written
 * and told to it.
 */
export function fitCurve(
  kind: IAutoMovieStagedCurve["kind"],
  read: (second: number, side: AutoMovieCompilerSide) => ICurveKnot | string,
  seconds: readonly number[],
  tolerance: number,
  shortest: number,
  heldEnd: boolean = false,
  proof?: IFitProof,
): IAutoMovieStagedCurve | string {
  const most: number = SHARE * tolerance;
  const pieces: IAutoMovieStagedCurve[] = [];
  let near: readonly number[] | null = null;
  // Both ends of what was written without a proof.
  let open: { readonly start: number; readonly end: number } | null = null;
  let openPieces: number = 0;
  const align = (
    knot: ICurveKnot,
    against: readonly number[] | null,
  ): ICurveKnot => {
    if (kind !== "attitude" || against === null || along(against, knot.value) >= 0) return knot;
    return {
      second: knot.second,
      value: knot.value.map((one: number): number => -one),
      rate: knot.rate.map((one: number): number => -one),
    };
  };
  const look = (
    second: number,
    side: AutoMovieCompilerSide,
    against: readonly number[] | null,
  ): ICurveKnot | string => {
    const found: ICurveKnot | string = read(second, side);
    return typeof found === "string" ? found : align(found, against);
  };
  const width: number = kind === "scalar" ? 1 : kind === "place" ? 3 : 4;
  const compareVal: Float64Array = new Float64Array(width);
  const compareRate: Float64Array = new Float64Array(width);
  /** Compare a reading with a piece. */
  const compare = (piece: IAutoMovieStagedCurve, knot: ICurveKnot): IReading => {
    readKnot.into(piece, knot.second, "right", compareVal, compareRate);
    let missSq: number = 0;
    let driftSq: number = 0;
    for (let c: number = 0; c < width; ++c) {
      const dv: number = compareVal[c]! - knot.value[c]!;
      const dr: number = compareRate[c]! - knot.rate[c]!;
      missSq += dv * dv;
      driftSq += dr * dr;
    }
    return {
      knot,
      miss: Math.sqrt(missSq),
      drift: Math.sqrt(driftSq),
    };
  };
  /** Whether the four numbers of an attitude surely keep their sign over some seconds. Others have none. */
  const keepsSign = (rates: Float64Array, { value }: ICurveKnot, span: number): boolean =>
    kind !== "attitude" || span * rates[1]! < lengthOf(value) / 2;

  /** Read between two readings until a bound covers the time between them. */
  const prove = (
    piece: IAutoMovieStagedCurve,
    steepest: number,
    from: IReading,
    to: IReading,
    known: Float64Array,
    prepared?: Float64Array | null,
    depth: number = 0,
  ): IVerdict => {
    const span: number = to.knot.second - from.knot.second;
    const covers = (rates: Float64Array): boolean => {
      const between: number = Math.min(
        (4 / 27) * span * (from.drift + to.drift) + restOf(rates, span),
        (span / 2) * (rates[1]! + steepest),
      );
      return Math.max(from.miss, to.miss) + between <= most && keepsSign(rates, from.knot, span);
    };
    const inherited = covers(known);
    const own = inherited ? known : prepared === undefined
      ? proof!.rates(from.knot.second, to.knot.second)
      : prepared;
    const rates: Float64Array = own ?? SHORTER;
    if (inherited || (own !== null && covers(own)))
      // Readings on opposite signs lie more than a half turn apart, which the piece does not follow.
      return kind === "attitude" && along(from.knot.value, to.knot.value) <= 0
        ? { type: "beyond" }
        : { type: "within" };
    const second: number = from.knot.second + span / 2;
    if (span <= CLOSEST * shortest || second <= from.knot.second || second >= to.knot.second)
      return { type: "open" };
    // The later half can begin where a bound exists. Where it does not either, no reading would help.
    let next: Float64Array | undefined;
    if (own === null) {
      if (span <= shortest) return { type: "open" };
      const later = proof!.rates(second, to.knot.second);
      if (later === null) return { type: "open" };
      next = later;
    }
    const found: ICurveKnot | string = look(second, "right", from.knot.value);
    if (typeof found === "string") return { type: "missing", reason: found };
    const middle: IReading = compare(piece, found);
    if (middle.miss > most) return { type: "beyond" };
    if (depth >= PROOF_LIMITS.halvings || openPieces >= PROOF_LIMITS.unmet) {
      ++openPieces;
      return { type: "open" };
    }
    // A null bound applies to every interval with this same start.
    const first: IVerdict = prove(piece, steepest, from, middle, rates, own === null ? null : undefined, depth + 1);
    if (first.type === "beyond" || first.type === "missing") return first;
    const last: IVerdict = prove(piece, steepest, middle, to, rates, next, depth + 1);
    return last.type === "within" ? first : last;
  };

  const lay = (
    from: ICurveKnot,
    to: ICurveKnot,
    preMid: ICurveKnot | null,
  ): string | null => {
    const span: number = to.second - from.second;
    if (proof?.miss) {
      const endKnot: ICurveKnot = align(to, from.value);
      const piece: IAutoMovieStagedCurve = knotCurve(kind, [from, endKnot]);
      if (proof.miss(piece, most) <= most) {
        pieces.push(piece);
        near = endKnot.value;
        return null;
      }
      if (span > shortest) {
        const at = from.second + span / 2;
        if (at <= from.second || at >= to.second)
          return `It changes too fast around ${from.second} s to be written within ${tolerance}.`;
        const right: ICurveKnot | string = look(at, "right", from.value);
        if (typeof right === "string") return right;
        const left: ICurveKnot | string = look(right.second, "left", from.value);
        return typeof left === "string" ? left : (lay(from, left, null) ?? lay(right, to, null));
      }
    }
    const rates: Float64Array | null = proof ? proof.rates(from.second, to.second) : null;
    if (rates !== null && restOf(rates, span) <= most && keepsSign(rates, from, span)) {
      const endKnot: ICurveKnot = align(to, from.value);
      pieces.push(knotCurve(kind, [from, endKnot]));
      near = endKnot.value;
      return null;
    }
    const middle: ICurveKnot | string = preMid !== null
      ? align(preMid, from.value)
      : look((from.second + to.second) / 2, "right", from.value);
    if (typeof middle === "string") return middle;
    // Each reading takes the side of the one before it, so a long turn keeps its direction.
    const endKnot: ICurveKnot = align(to, middle.value);
    const piece: IAutoMovieStagedCurve = knotCurve(kind, [from, endKnot]);
    const quarter: ICurveKnot | string = look(
      from.second + (endKnot.second - from.second) / 4,
      "right",
      from.value,
    );
    if (typeof quarter === "string") return quarter;
    const threeQuarter: ICurveKnot | string = look(
      from.second + (3 * (endKnot.second - from.second)) / 4,
      "right",
      middle.value,
    );
    if (typeof threeQuarter === "string") return threeQuarter;
    const readings: readonly IReading[] = [
      { knot: from, miss: 0, drift: 0 },
      compare(piece, quarter),
      compare(piece, middle),
      compare(piece, threeQuarter),
      { knot: endKnot, miss: 0, drift: 0 },
    ];
    let fits: boolean = readings.every(({ miss }): boolean => miss <= most);
    let proved: boolean = true;
    if (fits && proof) {
      const { coefficients } = piece;
      const steepest: number = curveVariation({ coefficients, seconds: span }, false)[1]!;
      for (let part: number = 1; fits && part < readings.length; ++part) {
        const verdict: IVerdict = prove(piece, steepest, readings[part - 1]!, readings[part]!, rates ?? SHORTER);
        if (verdict.type === "missing") return verdict.reason;
        fits = verdict.type !== "beyond";
        proved &&= verdict.type === "within";
      }
    }
    if (fits) {
      if (proof && !proved)
        open = { start: open === null ? from.second : open.start, end: endKnot.second };
      pieces.push(piece);
      near = endKnot.value;
      return null;
    }
    if (endKnot.second - from.second <= shortest || middle.second <= from.second || middle.second >= endKnot.second)
      return `It changes too fast around ${from.second} s to be written within ${tolerance}.`;
    const midLeft: ICurveKnot | string = look(
      middle.second,
      "left",
      from.value,
    );
    if (typeof midLeft === "string") return midLeft;
    return lay(from, midLeft, quarter) ??
      lay({ ...middle }, endKnot, threeQuarter);
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const from: ICurveKnot | string = look(seconds[index - 1]!, "right", near);
    if (typeof from === "string") return from;
    const to: ICurveKnot | string = look(seconds[index]!, "left", from.value);
    if (typeof to === "string") return to;
    const missing: string | null = lay(from, to, null);
    if (missing !== null) return missing;
  }
  const curve: IAutoMovieStagedCurve = chainCurves(pieces);
  const unproved = open as { readonly start: number; readonly end: number } | null;
  if (unproved !== null) proof!.open(unproved.start, unproved.end);
  if (!heldEnd) return curve;
  const last: ICurveKnot | string = look(seconds.at(-1)!, "right", near);
  return typeof last === "string" ? last : { ...curve, terminal: Float64Array.from(last.value) };
}

/** Greatest miss of the cubic that has the value and the rate of a movement at both ends of a part. */
function restOf(rates: Float64Array, span: number): number {
  return ((1 + BOUND_ROUNDING) * rates[4]! * span * span * span * span) / 384;
}

/** The dot product of two rows of numbers. */
function along(first: readonly number[], second: readonly number[]): number {
  return first.reduce((sum: number, one: number, c: number): number => sum + one * second[c]!, 0);
}

/** What the movement is at a second, and how far and how fast a piece leaves it there. */
interface IReading {
  readonly knot: ICurveKnot;
  readonly miss: number;
  readonly drift: number;
}

/** Whether a piece stays near the movement between two readings. */
type IVerdict =
  | { readonly type: "within" }
  | { readonly type: "open" }
  | { readonly type: "beyond" }
  | { readonly type: "missing"; readonly reason: string };
