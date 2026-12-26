import { asinBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";

/**
 * The fewest equal straight edges that replace an arc: their middles lie within
 * the permitted deviation of it, and none turns more than twenty degrees
 * from the last. A whole turn takes a multiple of four, which keeps its width and
 * depth.
 *
 * With `from`, corners on the arc also stand at every quarter direction inside
 * it, where the arc has its greatest height or width, if at most twice the edges
 * do that. A half circle so takes an even count. An arc whose ends admit none
 * stays within the deviation of its height.
 *
 * The middle of a chord over the angle `a` lies `2 r sin²(a / 4)` within the arc.
 * An edge that touches the arc instead has its corners `r (sec(a / 2) - 1)`
 * outside, which is the first formula for a radius one deviation larger.
 */
export function roundSegments(radius: number, degrees: number, { from, touch, within = DRAWN_DEVIATION, turn = ROUND_TURN }: {
  /** Least angle of the arc in degrees, counted from an axis of the round. */
  readonly from?: number;
  /** Whether corners or edges lie on the arc. */
  readonly touch?: "vertex" | "face";
  /** Metres an edge may lie off the arc. */
  readonly within?: number;
  /** Most degrees between two edges. */
  readonly turn?: number;
} = {}): number {
  if (
    !Number.isFinite(radius) ||
    radius < 0 ||
    !Number.isFinite(degrees) ||
    degrees < 0 ||
    !Number.isFinite(within) ||
    within <= 0 ||
    !Number.isFinite(turn) ||
    turn <= 0 ||
    (from !== undefined && !Number.isFinite(from))
  )
    throw new RangeError("Round arc requires finite positive dimensions");
  if (from !== undefined && degrees > 360)
    throw new RangeError("Round arc with phase alignment exceeds one full turn");
  const base: number = touch === "face" ? radius + within : radius;
  const chord: number = base > within
    ? 4 * asinBinary64(Math.sqrt(within / (2 * base))) * (180 / Math.PI)
    : 180;
  if (!(chord > 0))
    throw new RangeError("Round arc exceeds representable segment count");
  const multiple: number = degrees === 360 ? 4 : 1;
  const limit: number = Math.min(chord, turn);
  let groups: number = Math.max(1, Math.ceil(degrees / (multiple * limit)));
  // Step back by one group only if the smaller count strictly satisfies both
  // the exact turn inequality `degrees <= prev * turn` and the sagitta bound.
  if (groups > 1) {
    const prev: number = (groups - 1) * multiple;
    const fitsTurn: boolean =
      (binary64SumProductsSign([[degrees], [-prev, turn]]) ?? 1) <= 0;
    let fitsChord: boolean = true;
    if (base > within) {
      const quarterRad: number = (degrees * Math.PI) / (720 * prev);
      const s: number = sinBinary64(quarterRad);
      fitsChord = 2 * base * s * s <= within;
    }
    if (fitsTurn && fitsChord) --groups;
  }
  const fewest: number = multiple * groups;
  if (!Number.isSafeInteger(fewest) || fewest >= 0xffffffff)
    throw new RangeError("Round arc exceeds representable segment count");
  // An edge that touches the arc meets a quarter direction best with its middle.
  if (from === undefined || touch === "face") return fewest;
  // Reduce `from` modulo 90 degrees so large finite offsets never lose the +90
  // increment to floating-point ULP absorption.
  const phase: number = ((from % 90) + 90) % 90;
  const quarters: number[] = [];
  for (let offset: number = 90 - phase; offset < degrees; offset += 90) {
    quarters.push(offset / degrees);
    const next: number = offset + 90;
    if (!(next > offset)) break;
  }
  for (let count: number = fewest; count <= 2 * fewest; count += multiple)
    if (
      quarters.every((share: number): boolean => Math.abs(share * count - Math.round(share * count)) <= SHARE)
    )
      return count;
  return fewest;
}

/**
 * Most degrees from one straight edge to the next: 20 degrees bounds angular
 * deflection independently of radius so small and large arcs turn smoothly.
 */
const ROUND_TURN: number = 20;

/** Part of one edge that the rounding of an arc's ends can move a corner. */
const SHARE: number = 1e-9;
