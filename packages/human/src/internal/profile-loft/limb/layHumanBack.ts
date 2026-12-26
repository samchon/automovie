import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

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
 * The median of the back from the waist up to cervicale, as one arc.
 *
 * It leaves the hollow of the waist upright and runs forward to cervicale over its farthest
 * point, two thirds of the way up at the middle thoracic vertebrae where both ends lie one over
 * the other. The person's tape over the back says how far it stands out. With the mean tapes
 * of 2,208 women and 1,774 men the steepest parts of the arc lie 55 and 57 degrees apart.
 * Surface topography has 50.1 (8.2) and 49.6 (8.6) for that angle.
 *
 * ESTIMATE: one cubic stands for the row of the vertebrae.
 *
 * @param waist Back of the waist on the median, in millimetres.
 * @param nape Back neck point, in millimetres.
 * @returns Where the arc meets the section of a place, before the bones in millimetres. A place below the waist or
 *   above the nape has none.
 * @reference ANSUR 1988 (NATICK/TR-89/044) waist back length, natural indentation; Bioengineering 2022 (PMC9774435) table 4.
 */
export function layHumanBack(
  frame: ReturnType<typeof frameHumanLimb>, waist: AutoMovieVector3Tuple, nape: AutoMovieVector3Tuple,
  body: Partial<Pick<IAutoMovieHumanBodyMeasures, "backNeckToWaist" | "waistHeight">>,
): (place: number) => number | undefined {
  const rise: number = nape[1] - waist[1];
  // Along the straight line to a nape before the waist, the back would leave the hollow forwards and turn twice.
  const arc = (deep: number) => (share: number): AutoMovieVector3Tuple =>
    [0, waist[1] + rise * share, waist[2] + share * share * (nape[2] - waist[2] - deep * 27 / 4 * (1 - share))];
  const long = (deep: number): number => {
    const at: (share: number) => AutoMovieVector3Tuple = arc(deep);
    return Array.from({ length: PIECES }, (_, i) => V.norm(V.sub(at((i + 1) / PIECES), at(i / PIECES)))).reduce((sum, one) => sum + one, 0);
  };
  // The waist of the form lies within some millimetres of the height at which the person's tape ends.
  const tape: number = (body.backNeckToWaist ?? 0) * rise / (nape[1] - (body.waistHeight ?? waist[1]));
  // A back that stands out by half its height has a tape a half longer than its height. With a shorter tape than the flattest one it stays flat.
  const deep: number = tape > long(0) ? AutoMovieGeometryIllinois.root((one) => long(one) - tape, 0, rise / 2, LEVEL, ROUNDS) ?? rise / 2 : 0;
  const at: (share: number) => AutoMovieVector3Tuple = arc(deep);
  return (place: number): number | undefined => {
    const share: number | null = AutoMovieGeometryIllinois.root((one) => frame.ahead(at(one), place), 0, 1, LEVEL, ROUNDS);
    if (share === null) return undefined;
    const { origin, front } = frame(place);
    return V.dot(front, V.sub(at(share), origin));
  };
}
