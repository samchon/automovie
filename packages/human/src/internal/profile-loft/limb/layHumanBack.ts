import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import type { frameHumanLimb } from "./frameHumanLimb";

/** Pieces of the arc whose lengths add up to the tape. Twice as many move its depth by less than a tenth of a millimetre. */
const PIECES: number = 24;
/**
 * The tape, a place on the arc and its section agree to this length, in millimetres. The tape grows with
 * the square of the depth, so a coarser search would let a nearly straight back jump by some millimetres.
 */
const LEVEL: number = 1e-3;
const ROUNDS: number = 40;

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
  body: Pick<IAutoMovieHumanBodyMeasures, "sex"> & Partial<Pick<IAutoMovieHumanBodyMeasures, "backNeckToWaist" | "waistHeight">>,
): (place: number) => number | undefined {
  const rise: number = nape[1] - low;
  const high: number = 1 - FARTHEST[body.sex];
  const hollow: number = HOLLOW[body.sex] * rise;
  // ESTIMATE. A geometrically scaled double parabola concentrates the
  // lumbar turn in inverse proportion to the rise. On a shorter back allow
  // some slope at the waist, blending towards the single parabola with
  // half the peak curvature. Both keep the depths and the upright apex.
  // The second derivative in units of depth over squared span is
  // 2 (1 + upright). Scale it from four in proportion to the rise, down
  // to the two of a single parabola.
  const upright = Math.max(0, Math.min(1, 2 * rise / RISE[body.sex] - 1));
  const relative = RELATIVE[body.sex] * 2 / (1 + upright);
  // Short backs open into a single parabola with half the lumbar curvature, so they need more
  // lumbar share to keep the shorter thoracic arc within 10 deg / 35 mm; adult backs (`upright = 1`)
  // carry only `EXCESS` (0.35) of the surplus above `HOLLOW[sex]`.
  const excess: number = 1 - (1 - EXCESS) * upright;
  /** @param deep How far behind the nape the back stands. */
  const arc = (deep: number) => {
    // Keep the surveyed hollow on normal backs and moderate surplus lumbar depth on longer tapes.
    const depth: number = hollow + excess * Math.max(0, relative * deep - hollow);
    return (share: number): AutoMovieVector3Tuple => {
      const down: number = Math.max(0, 1 - share / high);
      const up: number = Math.max(0, (share - high) / (1 - high));
      const paired: number = down <= 0.5
        ? 2 * down * down
        : 1 - 2 * (1 - down) * (1 - down);
      const lumbar = upright * paired + (1 - upright) * down * down;
      return [
        0,
        low + rise * share,
        nape[2] - deep + depth * lumbar + deep * up * up,
      ];
    };
  };
  const long = (deep: number): number => {
    const at: (share: number) => AutoMovieVector3Tuple = arc(deep);
    let previous: AutoMovieVector3Tuple = at(0);
    let sum: number = 0;
    for (let i: number = 1; i <= PIECES; ++i) {
      const point: AutoMovieVector3Tuple = at(i / PIECES);
      sum += V.norm(V.sub(point, previous));
      previous = point;
    }
    return sum;
  };
  // The waist of the form lies within some millimetres of the height at which the person's tape ends.
  const tape: number = (body.backNeckToWaist ??
    0) * rise /
    (nape[1] -
    (body.waistHeight ??
    low));
  // A back that stands out by half its height has a tape a half longer than its height. With a shorter tape than the flattest one it stays under cervicale.
  const deep: number = tape > long(0)
    ? (AutoMovieGeometryIllinois.root((one) => long(one) - tape, 0, rise / 2, LEVEL, ROUNDS) ?? rise / 2)
    : 0;
  const at: (share: number) => AutoMovieVector3Tuple = arc(deep);
  return (place: number): number | undefined => {
    const over = (share: number): number => frame.ahead(at(share), place);
    // The waist itself lies on the end of the back.
    const share: number | null = Math.abs(over(0)) <= LEVEL
      ? 0
      : AutoMovieGeometryIllinois.root(over, 0, 1, LEVEL, ROUNDS);
    if (share === null) return undefined;
    const { origin, front } = frame(place);
    return V.dot(front, V.sub(at(share), origin));
  };
}
