import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import type { frameHumanLimb } from "./frameHumanLimb";

/**
 * The tape agrees to this length, in millimetres. The tape grows with
 * the square of the depth, so a coarser search would let a nearly straight back jump by some millimetres.
 */
const LEVEL: number = 1e-3;
const ROUNDS: number = 40;
/** Two endpoints within half a tenth of a millimetre share the same solved back arc. */
const SAME: number = 0.05;

/**
 * How far below cervicale the back stands farthest out, against the height between cervicale and the waist. It lies 145 mm
 * down on women and 184 on men, whose hollow of the waist is 370 and 420 down.
 */
const FARTHEST: Readonly<Record<IAutoMovieHumanBodyMeasures["sex"], number>> = {
  female: 0.39,
  male: 0.44,
};
/** How far the hollow of the waist lies before that point, against the same height: 40.4 mm on women and 41.2 on men. */
const HOLLOW: Readonly<Record<IAutoMovieHumanBodyMeasures["sex"], number>> = {
  female: 0.109,
  male: 0.098,
};
/** Heights of the same mean traces, in millimetres. */
const RISE: Readonly<Record<IAutoMovieHumanBodyMeasures["sex"], number>> = {
  female: 370,
  male: 420,
};

/**
 * Share of the excess lumbar hollow above the surveyed mean carried onto longer tapes.
 * ESTIMATE (0 <= EXCESS <= 1, holds across adult and minor builds, both sexes):
 * retains the surveyed mean `HOLLOW[sex]` on normal backs instead of inflating lumbar
 * lordosis linearly, while allowing moderate lumbar depth growth on strongly curved backs.
 */
const EXCESS: number = 0.35;
/**
 * Ratio of the lumbar hollow to the projection behind cervicale on the same mean traces.
 * ESTIMATE. When a tape is longer, carry a moderated share (`EXCESS`) of the surplus depth above `HOLLOW[sex]`.
 * On a shorter tape keep the measured hollow while the projection may disappear.
 */
const RELATIVE: Readonly<Record<IAutoMovieHumanBodyMeasures["sex"], number>> = {
  female: 40.4 / 36.9,
  male: 41.2 / 50.8,
};

/**
 * The median of the back from the waist up to cervicale.
 *
 * From cervicale it turns evenly to its farthest point, where it is upright. From there it runs
 * into the hollow of the waist, which it leaves upright on the mean traces.
 * Laid through the mean vertebral angles of 132 women and 69 men, the upper part is off by 1.5 mm at most. The
 * person's tape over the back says how far it stands out behind cervicale. No tape tells how deep the hollow is, so it has
 * the depth of the same people and goes back with the rest.
 *
 * ESTIMATE. Two parabolas lead into the hollow. With upright ends their peak second derivative
 * is four times the depth over the squared rise, against six for a cubic. A longer tape no longer
 * concentrates the entire change in the short span between the thoracic apex and cervicale.
 *
 * @param low Height of the waist, in millimetres.
 * @param nape Back neck point, in millimetres.
 * @returns Where the back meets the section of a place, before the bones in millimetres. A place below the waist or
 *   above the nape has none.
 * @reference ANSUR 1988 (NATICK/TR-89/044) waist back length, natural indentation; Bioengineering 2022 (PMC9774435) table 4;
 *   Frontiers in Rehabilitation Sciences 2026 (10.3389/fresc.2026.1930857); PMC8557038 and PMC6078251 for the angle.
 */
export function layHumanBack(
  frame: ReturnType<typeof frameHumanLimb>, low: number, nape: AutoMovieVector3Tuple,
  body: layHumanBack.IBody,
  solved?: layHumanBack.IArc,
): (place: number) => number | undefined {
  const arc: layHumanBack.IArc = solved
    && solved.measurements.sex === body.sex
    && solved.measurements.backNeckToWaist === body.backNeckToWaist
    && solved.measurements.waistHeight === body.waistHeight
    && Math.abs(solved.low - low) <= SAME
    && Math.abs(solved.nape[1] - nape[1]) <= SAME
    && Math.abs(solved.nape[2] - nape[2]) <= SAME
    ? solved
    : layHumanBack.solve(low, nape, body);
  const { knots, at, point } = arc;
  // Each span is quadratic. The endpoints and the one midpoint that
  // brackets the plane are shared between the neck and trunk readers.
  return (place: number): number | undefined => {
    const { origin, along, front } = frame(place);
    const over = (i: number): number => AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(point(i), origin));
    const answer = (i: number): number => AutoMovieGeometrySolidVector.dot(front, AutoMovieGeometrySolidVector.sub(point(i), origin));
    let f0: number = over(0);
    if (Math.abs(f0) <= LEVEL) return answer(0);
    const last: number = over(6);
    if (Math.abs(last) <= LEVEL) return answer(6);
    let share: number | null = null;
    for (let i: number = 0; i < 3; ++i) {
      const f1: number = i === 2 ? last : over(2 * i + 2);
      if (Math.abs(f1) <= LEVEL) return answer(2 * i + 2);
      if ((f0 < 0) === (f1 < 0)) {
        f0 = f1;
        continue;
      }
      const [s0, s1]: [number, number] = [knots[i]!, knots[i + 1]!];
      const fm: number = over(2 * i + 1);
      const a: number = 2 * (f0 + f1 - 2 * fm);
      const b: number = f1 - f0 - a;
      const c: number = f0;
      let t: number;
      if (Math.abs(a) < 1e-12) {
        t = -c / b;
      } else {
        const root: number = Math.sqrt(Math.max(0, b * b - 4 * a * c));
        const q: number = -0.5 * (b + (b >= 0 ? root : -root));
        const r1: number = q !== 0 ? q / a : 0;
        const r2: number = q !== 0 ? c / q : 0;
        t = r1 >= -1e-9 && r1 <= 1 + 1e-9 ? r1 : r2;
      }
      share = s0 + Math.max(0, Math.min(1, t)) * (s1 - s0);
      break;
    }
    if (share === null) return undefined;
    return AutoMovieGeometrySolidVector.dot(front, AutoMovieGeometrySolidVector.sub(at(share), origin));
  };
}

export namespace layHumanBack {
  export type IBody = Pick<IAutoMovieHumanBodyMeasures, "sex">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "backNeckToWaist" | "waistHeight">>;

  export interface IArc {
    /** The tape and form shared by the two cuts of this trunk. */
    readonly measurements: IBody;
    readonly knots: readonly number[];
    /** Even indices are endpoints and odd indices are the intervening midpoints. */
    point(index: number): AutoMovieVector3Tuple;
    readonly low: number;
    readonly nape: AutoMovieVector3Tuple;
    readonly high: number;
    readonly deep: number;
    at(share: number): AutoMovieVector3Tuple;
  }

  /** Solve the piecewise-parabolic back arc once from the waist height, nape point and tape length. */
  export function solve(
    low: number,
    nape: AutoMovieVector3Tuple,
    body: IBody,
    onLength?: () => void,
  ): IArc {
    const { sex, backNeckToWaist, waistHeight } = body;
    const [, height, forward] = nape;
    const rise: number = height - low;
    const high: number = 1 - FARTHEST[sex];
    const hollow: number = HOLLOW[sex] * rise;
    // ESTIMATE. A geometrically scaled double parabola concentrates the
    // lumbar turn in inverse proportion to the rise. On a shorter back allow
    // some slope at the waist, blending towards the single parabola with
    // half the peak curvature. Both keep the depths and the upright apex.
    // The second derivative in units of depth over squared span is
    // 2 (1 + upright). Scale it from four in proportion to the rise, down
    // to the two of a single parabola.
    const upright: number = Math.max(0, Math.min(1, 2 * rise / RISE[sex] - 1));
    const relative: number = RELATIVE[sex] * 2 / (1 + upright);
    // Short backs open into a single parabola with half the lumbar curvature, so they need more
    // lumbar share to keep the shorter thoracic arc within 10 deg / 35 mm; adult backs (`upright = 1`)
    // carry only `EXCESS` (0.35) of the surplus above `HOLLOW[sex]`.
    const excess: number = 1 - (1 - EXCESS) * upright;
    const depthOf = (deep: number): number => hollow + excess * Math.max(0, relative * deep - hollow);
    const dyLumbar: number = rise * high / 2;
    const dyUpper: number = rise * (1 - high);
    // Exact arc length of the three quadratic pieces, without chord discretization.
    const long = (deep: number): number => {
      onLength?.();
      const kL: number = depthOf(deep) / (rise * high);
      const mWaist: number = -2 * (1 - upright) * kL;
      const mMid: number = -(1 + upright) * kL;
      const mNape: number = 2 * deep / dyUpper;
      return parabolaLength(dyLumbar, mWaist, mMid)
        + parabolaLength(dyLumbar, mMid, 0)
        + parabolaLength(dyUpper, 0, mNape);
    };
    // The waist of the form lies within some millimetres of the height at which the person's tape ends.
    const tape: number = (backNeckToWaist ?? 0) * rise / (height - (waistHeight ?? low));
    // A back that stands out by half its height has a tape a half longer than its height. With a shorter tape than the flattest one it stays under cervicale.
    const shortest: number = tape > rise ? long(0) : rise;
    const deep: number = tape > shortest
      ? (AutoMovieGeometryIllinois.root((one) => (one === 0 ? shortest : long(one)) - tape, 0, rise / 2, LEVEL, ROUNDS) ?? rise / 2)
      : 0;
    const depth: number = depthOf(deep);
    const at = (share: number): AutoMovieVector3Tuple => {
      const down: number = Math.max(0, 1 - share / high);
      const up: number = Math.max(0, (share - high) / (1 - high));
      const paired: number = down <= 0.5
        ? 2 * down * down
        : 1 - 2 * (1 - down) * (1 - down);
      const lumbar: number = upright * paired + (1 - upright) * down * down;
      return [
        0,
        low + rise * share,
        forward - deep + depth * lumbar + deep * up * up,
      ];
    };
    const knots: readonly number[] = [0, high / 2, high, 1];
    const samples: AutoMovieVector3Tuple[] = [];
    const arc: IArc = {
      low, nape: [0, height, forward], high, deep, at, knots,
      measurements: {
        sex,
        ...(backNeckToWaist !== undefined && { backNeckToWaist }),
        ...(waistHeight !== undefined && { waistHeight }),
      },
      point: (index) => {
        const i: number = Math.floor(index / 2);
        samples[index] ??= arc.at(index % 2 === 0 ? knots[i]! : (knots[i]! + knots[i + 1]!) / 2);
        return samples[index];
      },
    };
    return arc;
  }
}

/** Exact arc length of a quadratic curve z(y) over height `dy` with end slopes `m0` and `m1`. */
function parabolaLength(dy: number, m0: number, m1: number): number {
  const dm: number = m1 - m0;
  if (Math.abs(dm) < 1e-9) return dy * Math.sqrt(1 + m0 * m0);
  const antideriv = (m: number): number => {
    const root: number = Math.sqrt(1 + m * m);
    const log: number = m >= 0 ? AutoMovieGeometryMath.log(m + root) : -AutoMovieGeometryMath.log(-m + root);
    return 0.5 * (m * root + log);
  };
  return dy * (antideriv(m1) - antideriv(m0)) / dm;
}
