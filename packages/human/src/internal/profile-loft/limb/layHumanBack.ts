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
 * How far below cervicale the back stands farthest out, against the height between cervicale and the waist. It lies 145 mm
 * down on women and 184 on men, whose hollow of the waist is 370 and 420 down.
 */
const FARTHEST: Readonly<Record<IAutoMovieHumanBodyMeasures["sex"], number>> = { female: 0.39, male: 0.44 };

/**
 * The median of the back from the waist up to cervicale.
 *
 * From cervicale it turns evenly to its farthest point, where it is upright. From there it runs
 * into the hollow of the waist, which it leaves upright too, and is steepest halfway between the two.
 * Laid through the mean vertebral angles of 132 women and 69 men, the upper part is off by 1.5 mm at most. The
 * person's tape over the back says how far it stands out. With the mean tapes of 2,208 women
 * and 1,774 men the steepest parts lie 51 and 53 degrees apart, as on the backs of two other groups.
 *
 * ESTIMATE: a parabola and a cubic stand for the row of the vertebrae.
 *
 * @param waist Back of the waist on the median, in millimetres.
 * @param nape Back neck point, in millimetres.
 * @returns Where the back meets the section of a place, before the bones in millimetres. A place below the waist or
 *   above the nape has none.
 * @reference ANSUR 1988 (NATICK/TR-89/044) waist back length, natural indentation; Bioengineering 2022 (PMC9774435) table 4;
 *   Frontiers in Rehabilitation Sciences 2026 (10.3389/fresc.2026.1930857); PMC8557038 and PMC6078251 for the angle.
 */
export function layHumanBack(
  frame: ReturnType<typeof frameHumanLimb>, waist: AutoMovieVector3Tuple, nape: AutoMovieVector3Tuple,
  body: Pick<IAutoMovieHumanBodyMeasures, "sex"> & Partial<Pick<IAutoMovieHumanBodyMeasures, "backNeckToWaist" | "waistHeight">>,
): (place: number) => number | undefined {
  const rise: number = nape[1] - waist[1];
  const high: number = 1 - FARTHEST[body.sex];
  /** How far a nape before the waist lies before it. A farthest point before the waist would turn the back once more. */
  const least: number = Math.max(0, nape[2] - waist[2]);
  /** @param deep How much farther behind the nape than that the back stands. */
  const arc = (deep: number) => (share: number): AutoMovieVector3Tuple => {
    const far: number = nape[2] - least - deep;
    const [low, up]: [number, number] = [Math.min(1, share / high), Math.max(0, (share - high) / (1 - high))];
    return [0, waist[1] + rise * share, waist[2] + (far - waist[2]) * low * low * (3 - 2 * low) + (nape[2] - far) * up * up];
  };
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
