import type { IAutoMovieAngleRange } from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/*
 * Candidate full angles for maximizing the absolute bilinear form
 * `[cos(x/2),sin(x/2)] M [cos(y/2),sin(y/2)]^T` on a degree-valued box. Matrix
 * entries are row-major. Reference coordinates are clipped to the box. The list
 * contains the reference, feasible top singular-vector pair, each boundary's
 * sinusoidal maximum and reference point, and all corners.
 *
 * For equal singular values, an orthogonal matrix's optimal set is
 * `x-sign*y=phase+360*k`. Reference projections onto both orthogonal limiting
 * families are always added. For other matrices these are merely additional
 * feasible candidates: they never exclude the SVD or boundary maxima. No
 * numerical-rank threshold changes the candidate set.
 *
 * The caller scores actual reconstructed rotations. This operation neither
 * scores quaternion composition nor turns coupled joint limits into a box.
 * Invalid ordered inputs throw; unrepresentable whole-turn indices
 * return null so a caller can retain its existing general solver. The
 * preparation owns a box's range admission, endpoints, boundary sines and
 * cosines and range-only bounds; a target owns its aliases, candidate list and
 * reference. On a bounded interval narrower than a half-turn, one nearest alias
 * suffices when the fixed width proves the remaining turns cannot enter.
 *
 * Method: David Eberly, Constrained Quaternions Using Euler Angles, sections
 * 2.3 and 3.1–3.5:
 * https://www.geometrictools.com/Documentation/ConstrainedQuaternions.pdf The
 * general two-by-two SVD and limiting-family projections are derived below.
 */
export namespace bilinearAngleBoxCandidates {
  /*
   * Fixed-box preparation with query-local matrices, references and candidates:
   * a fresh candidate list or refusal for each matrix/reference on this box.
   */
  export interface IPrepared {
    /*
     * Preserve direct enumeration, candidate order and query-local alias
     * ownership.
     */
    (
      matrix: readonly [number, number, number, number],
      reference: readonly [number, number],
    ): [number, number][] | null;

    /*
     * Completed [x0,y0,x1,y1,...] list in the same order, without per-pair
     * tuples.
     */
    fromScalarsFlat(
      m00: number,
      m01: number,
      m10: number,
      m11: number,
      referenceX: number,
      referenceY: number,
    ): number[] | null;

    /*
     * Same row-major objective and reference, without allocating argument
     * tuples.
     */
    fromScalars(
      m00: number,
      m01: number,
      m10: number,
      m11: number,
      referenceX: number,
      referenceY: number,
    ): [number, number][] | null;
  }

  /*
   * Prepare an unchanged rig-angle box for repeated queries.
   */
  export function prepare(
    ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
  ): IPrepared {
    const admitted: boolean = !ranges.some(
      (range: IAutoMovieAngleRange): boolean => range.min > range.max,
    );
    const enumerate: IPrepared["fromScalarsFlat"] = prepareBox(ranges);
    const scalar: IPrepared["fromScalarsFlat"] = (
      m00: number,
      m01: number,
      m10: number,
      m11: number,
      referenceX: number,
      referenceY: number,
    ): number[] | null => {
      if (!admitted)
        throw new Error("Bilinear angle boxes require ordered inputs.");
      return enumerate(m00, m01, m10, m11, referenceX, referenceY);
    };
    return Object.assign(
      (
        matrix: readonly [number, number, number, number],
        reference: readonly [number, number],
      ): [number, number][] | null =>
        pairsOf(
          scalar(
            matrix[0],
            matrix[1],
            matrix[2],
            matrix[3],
            reference[0],
            reference[1],
          ),
        ),
      {
        fromScalars: (
          m00: number,
          m01: number,
          m10: number,
          m11: number,
          referenceX: number,
          referenceY: number,
        ): [number, number][] | null =>
          pairsOf(scalar(m00, m01, m10, m11, referenceX, referenceY)),
        fromScalarsFlat: scalar,
      },
    );
  }
}

/*
 * Preserve existing fresh tuple output after the entire shared enumeration
 * finishes.
 */
function pairsOf(flat: number[] | null): [number, number][] | null {
  if (flat === null) return null;
  const pairs: [number, number][] = [];
  for (let offset: number = 0; offset < flat.length; offset += 2)
    pairs.push([flat[offset]!, flat[offset + 1]!]);
  return pairs;
}

/*
 * Full degrees of a radian.
 */
const TO_DEGREES: number = 180 / Math.PI;

/*
 * Half radians of a full degree.
 */
const HALF_RADIANS: number = Math.PI / 360;

/*
 * The enumeration on one box, read for each matrix and reference.
 */
function prepareBox(
  ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
): bilinearAngleBoxCandidates.IPrepared["fromScalarsFlat"] {
  const xEnds: readonly IBoundary[] = boundaries(ranges[0]);
  const yEnds: readonly IBoundary[] = boundaries(ranges[1]);
  const liftX: (anchor: number) => ILift = prepareLift(ranges[0]);
  const liftY: (anchor: number) => ILift = prepareLift(ranges[1]);
  const rotated: IFamilyReader = prepareFamily(ranges, 1);
  const reflected: IFamilyReader = prepareFamily(ranges, -1);
  return (
    m00: number,
    m01: number,
    m10: number,
    m11: number,
    referenceX: number,
    referenceY: number,
  ): number[] | null => {
    const anchorX: number = Math.max(
      ranges[0].min,
      Math.min(ranges[0].max, referenceX),
    );
    const anchorY: number = Math.max(
      ranges[1].min,
      Math.min(ranges[1].max, referenceY),
    );
    const x: ILift = liftX(anchorX);
    const y: ILift = liftY(anchorY);
    const points: number[] = [];
    let representable: boolean = append(points, x(anchorX), y(anchorY));
    const scale: number = Math.max(
      Math.abs(m00),
      Math.abs(m01),
      Math.abs(m10),
      Math.abs(m11),
    );
    if (scale === 0) return representable ? points : null;
    const a: number = m00 / scale;
    const b: number = m01 / scale;
    const c: number = m10 / scale;
    const d: number = m11 / scale;

    // M=R(alpha) diag(s,t) R(beta)^T with s>=|t| gives
    // (a+d,c-b)=(s+t)(cos(alpha-beta),sin(alpha-beta)) and
    // (a-d,c+b)=(s-t)(cos(alpha+beta),sin(alpha+beta)).
    // Thus the two phases give the top pair without squaring M's condition.
    const rotationPhase: number = Math.atan2(c - b, a + d);
    const reflectionPhase: number = Math.atan2(c + b, a - d);
    representable =
      append(
        points,
        x((rotationPhase + reflectionPhase) * TO_DEGREES),
        y((reflectionPhase - rotationPhase) * TO_DEGREES),
      ) && representable;
    for (const first of xEnds)
      for (const second of yEnds)
        representable =
          append(points, x(first.angle), y(second.angle)) && representable;

    // A fixed boundary leaves A*cos(variable/2)+B*sin(variable/2).
    // All absolute maxima have atan2(B,A)+k*pi as their half angle.
    for (const { angle, cosine, sine } of xEnds) {
      const A: number = a * cosine + c * sine;
      const B: number = b * cosine + d * sine;
      if (A !== 0 || B !== 0)
        representable =
          append(points, x(angle), y(2 * Math.atan2(B, A) * TO_DEGREES)) &&
          representable;
      representable = append(points, x(angle), y(anchorY)) && representable;
    }
    for (const { angle, cosine, sine } of yEnds) {
      const A: number = a * cosine + b * sine;
      const B: number = c * cosine + d * sine;
      if (A !== 0 || B !== 0)
        representable =
          append(points, x(2 * Math.atan2(B, A) * TO_DEGREES), y(angle)) &&
          representable;
      representable = append(points, x(anchorX), y(angle)) && representable;
    }
    for (const line of [
      rotated(anchorX, anchorY, rotationPhase),
      reflected(anchorX, anchorY, reflectionPhase),
    ])
      if (line === null) representable = false;
      else
        for (const point of line)
          representable =
            append(points, x(point.x), y(point.y)) && representable;
    return representable ? points : null;
  };
}

/*
 * Admit an actual pair once; no coordinate is clamped into the interval.
 * Returns whether the whole-turn index of both coordinates is representable.
 */
function append(
  points: number[],
  a: number | null | undefined,
  b: number | null | undefined,
): boolean {
  if (a === undefined || b === undefined) return false;
  if (a === null || b === null) return true;

  // Coordinates are finite, so === merges +/-0. The actual first pair keeps its
  // original coordinate signs.
  for (let offset: number = 0; offset < points.length; offset += 2)
    if (points[offset] === a && points[offset + 1] === b) return true;
  points.push(a, b);
  return true;
}

/*
 * The admitted full-turn alias of an angle nearest the axis's reference, null
 * where none is inside, undefined where its turn index is unrepresentable.
 */
type ILift = (angle: number) => number | null | undefined;

/*
 * Prepare one axis, then one clipped reference coordinate on it, for the
 * aliases nearest that coordinate.
 */
function prepareLift(range: IAutoMovieAngleRange): (anchor: number) => ILift {
  const tight: boolean = narrow(range);
  const bounded: boolean =
    Math.abs(range.min) <= Number.MAX_SAFE_INTEGER &&
    Math.abs(range.max) <= Number.MAX_SAFE_INTEGER;
  const nearest: (angle: number) => number =
    AutoMovieEngineMath.prepareNearestAngleAlias(range);
  return (anchor: number): ILift =>
    (angle: number): number | null | undefined => {
      // A box at most 179 degrees wide contains only aliases within 179
      // degrees of the anchor. On these bounded numbers every rounded
      // intermediate is within 2^-39 degrees of its exact value, so any other
      // turn remains more than 179 degrees away. If the nearest turn misses,
      // the nearest alias cannot put a different turn inside. Retain the
      // exact original round, multiply and add, including its zero signs.
      if (tight && Math.abs(angle) <= 1024) {
        const shifted: number =
          angle + 360 * Math.round((anchor - angle) / 360);
        return shifted >= range.min && shifted <= range.max ? shifted : null;
      }
      const turn: number = Math.round((anchor - angle) / 360);
      const shifted: number = angle + 360 * turn;
      // For an angle inside these bounded intervals, all three index numerators
      // have magnitude at most 2*MAX_SAFE_INTEGER. Division by 360 keeps ceil,
      // floor and round strictly inside the safe-integer range. Their admission
      // cannot refuse; retain the original turn/add/nearestAlias arithmetic.
      if (
        bounded &&
        (Object.is(angle, anchor) ||
          (angle >= range.min && angle <= range.max))
      ) {
        // A zero turn keeps this admitted angle inside, including either zero
        // sign produced by the original multiplication and addition above.
        if (turn === 0) return shifted;
      } else if (
        !(Math.floor((range.max - angle) / 360) <= Number.MAX_SAFE_INTEGER)
      )
        return undefined;
      const value: number = nearest(shifted);
      return value >= range.min && value <= range.max ? value : null;
    };
}

/*
 * The closest reference points of one feasible orthogonal-family line, null
 * where a turn index is unrepresentable.
 */
type IFamilyReader = (
  anchorX: number,
  anchorY: number,
  phase: number,
) => readonly IPoint[] | null;

/*
 * Prepare one limiting family of the box, read for each reference and phase.
 */
function prepareFamily(
  ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
  sign: 1 | -1,
): IFamilyReader {
  const minimum: number =
    ranges[0].min - sign * (sign === 1 ? ranges[1].max : ranges[1].min);
  const maximum: number =
    ranges[0].max - sign * (sign === 1 ? ranges[1].min : ranges[1].max);
  return (
    anchorX: number,
    anchorY: number,
    phase: number,
  ): readonly IPoint[] | null => {
    const phaseDegrees: number = 2 * phase * TO_DEGREES;
    const first: number = Math.ceil((minimum - phaseDegrees) / 360);
    const last: number = Math.floor((maximum - phaseDegrees) / 360);
    const near: number = (anchorX - sign * anchorY - phaseDegrees) / 360;
    const below: number = Math.floor(near);
    const above: number = Math.ceil(near);
    if (above > Number.MAX_SAFE_INTEGER) return null;
    if (first > last) return [];
    const lowerIndex: number = Math.max(first, Math.min(last, below));
    const upperIndex: number = Math.max(first, Math.min(last, above));
    const points: IPoint[] = [];
    for (let choice: number = 0; choice < 2; choice++) {
      if (choice === 1 && upperIndex === lowerIndex) continue;
      const rawIndex: number = choice === 0 ? lowerIndex : upperIndex;

      // Set iteration canonicalized -0 to +0 before the intercept arithmetic.
      const index: number = rawIndex === 0 ? 0 : rawIndex;
      const intercept: number = phaseDegrees + 360 * index;
      const low: number = Math.max(
        ranges[1].min,
        sign === 1 ? ranges[0].min - intercept : intercept - ranges[0].max,
      );
      const high: number = Math.min(
        ranges[1].max,
        sign === 1 ? ranges[0].max - intercept : intercept - ranges[0].min,
      );
      if (low > high) continue;
      const y: number = Math.max(
        low,
        Math.min(high, (sign * (anchorX - intercept) + anchorY) / 2),
      );
      points.push({ x: sign * y + intercept, y });
    }
    return points;
  };
}

/*
 * Keep a one-degree margin from a half-turn and bound all lift intermediates.
 */
function narrow(range: IAutoMovieAngleRange): boolean {
  return (
    Math.abs(range.min) <= 1024 &&
    Math.abs(range.max) <= 1024 &&
    range.max - range.min <= 179
  );
}

/*
 * Share identical boundaries while keeping distinct signed zeros, each with its
 * half-angle components.
 */
function boundaries(range: IAutoMovieAngleRange): readonly IBoundary[] {
  const angles: readonly number[] = Object.is(range.min, range.max)
    ? [range.min]
    : [range.min, range.max];
  return angles.map(
    (angle: number): IBoundary => ({
      angle,
      cosine: Math.cos(angle * HALF_RADIANS),
      sine: Math.sin(angle * HALF_RADIANS),
    }),
  );
}

/*
 * One proposed pair of full angles.
 */
interface IPoint {
  x: number;
  y: number;
}

/*
 * One fixed full angle's half-angle components, used only as coefficients.
 */
interface IBoundary {
  /*
   * The full angle, in degrees.
   */
  angle: number;

  /*
   * Cosine of the half angle.
   */
  cosine: number;

  /*
   * Sine of the same original angle-times-half-radians expression.
   */
  sine: number;
}
