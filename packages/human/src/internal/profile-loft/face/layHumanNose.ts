import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanNose,
} from "@automovie/interface";

import { HUMAN_NOSTRIL_DROP } from "./HUMAN_NOSTRIL_DROP";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanNose } from "./IHumanNose";

/**
 * The underside of the nose rises by so many degrees less than the line from the subnasale to
 * the tip, women then men. That line rises 38.6 and 35.5 degrees on the mean heads of this
 * package, the underside 25.2 and 23.9.
 *
 * @reference Arnett et al. (1999), Am J Orthod Dentofacial Orthop 116:239-253, 26 white women and 20 white men:
 *   the underside stands 103.5 and 106.4 degrees on the upper lip, whose border lies 3.7 and 3.3 mm before the
 *   subnasale and 13.6 and 16.9 mm under it, with heads held 3.5 degrees higher than level
 */
const UNDER: readonly [women: number, men: number] = [13.4, 11.6];
/** Where the wing is widest: ahead and out as shares of the way ahead to the tip. ESTIMATE: the lower half of a wing whose rim lies 2 mm over the columella and its groove 14. */
const WING: AutoMovieVector2Tuple = [-0.06, -0.3];
/**
 * Shares of the width of the nose that the columella between both nostrils and the wing beside each take, women then men:
 * 6.92 and 7.18 mm, and 4.74 and 4.99, of the mean widths 32.6 and 36.1. The nostril lies in the middle between them.
 */
const COLUMELLA: readonly [women: number, men: number] = [0.212, 0.199];
const BLADE: readonly [women: number, men: number] = [0.145, 0.138];
/**
 * The opening where the person states none: its length and its breadth as shares of the width of the nose, the angle in
 * degrees by which its front end leans to the midline, and its middle as a share of the way from the subnasale to the tip.
 *
 * Use the same sample for both diameters and the alar breadth. ESTIMATE: the
 * ratios of these adult means also size other noses. The inclination of
 * one opening and its position remain estimates. The survey gives the
 * angle between two openings.
 *
 * @reference https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE00556011
 *   Korean adults, 265 subjects. The two male lengths are 12.0 and 12.1 mm.
 */
const NOSTRIL = {
  length: [10.8 / 37.2, (12 + 12.1) / (2 * 40.7)],
  breadth: [6 / 37.2, 6.6 / 40.7],
  angle: 33,
  ahead: 0.28,
} as const;
/** Lay the frame of one person's nose by its landmarks on the midline and its own measures. */
export function layHumanNose(
  { sellion, subnasale, pronasale }: Pick<IHumanHead["landmarks"], "sellion" | "subnasale" | "pronasale">,
  sex: IAutoMovieHumanBodyMeasures["sex"],
  { width, nostrilLength, nostrilBreadth, nostrilAngle = NOSTRIL.angle }: IAutoMovieHumanNose,
  front: IHumanHead["front"],
): IHumanNose {
  const own: 0 | 1 = sex === "female" ? 0 : 1;
  const chord: number = AutoMovieGeometryMath.atan2(
    pronasale[1] - subnasale[1],
    pronasale[2] - subnasale[2],
  );
  const rise: number = chord - UNDER[own] * Math.PI / 180;
  const [sin, cos]: [number, number] = [
    AutoMovieGeometryMath.sin(rise),
    AutoMovieGeometryMath.cos(rise),
  ];
  const read = (
    [, up, forward]: AutoMovieVector3Tuple,
  ): AutoMovieVector2Tuple => {
    const [y, z]: [number, number] = [
      up - subnasale[1],
      forward - subnasale[2],
    ];
    return [y * sin + z * cos, z * sin - y * cos];
  };
  const place: IHumanNose["place"] = (left, ahead, out) =>
    [
      left,
      subnasale[1] + ahead * sin - out * cos,
      subnasale[2] + ahead * cos + out * sin,
    ];
  const tip: AutoMovieVector2Tuple = read(pronasale);
  const [long] = tip;
  const turned: number = nostrilAngle * Math.PI / 180;
  const along: number = AutoMovieGeometryMath.cos(turned);
  const across: number = AutoMovieGeometryMath.sin(turned);
  // Each edge is straight between samples. Its extrema are at the endpoints.
  const limits = (length: number, breadth: number): AutoMovieVector2Tuple => {
    let rear: number = 0;
    let front: number = 0;
    for (const [x, y] of HUMAN_NOSTRIL_DROP) {
      const at: number = length / 2 * x * along + breadth / 2 * y * across;
      rear = Math.min(rear, at);
      front = Math.max(front, at);
    }
    return [rear, front];
  };
  const [back, far] = limits(NOSTRIL.length[own], NOSTRIL.breadth[own]);
  const size: number = Math.min(width, ROOM * long / (far - back));
  const [length, breadth]: [number, number] = [
    nostrilLength ?? NOSTRIL.length[own] * size,
    nostrilBreadth ?? NOSTRIL.breadth[own] * size,
  ];
  const deep: number = nostrilLength === undefined && nostrilBreadth === undefined
    ? -back * size
    : -limits(length, breadth)[0];
  const middle: number = Math.max(NOSTRIL.ahead * long, SILL * long + deep);
  const fall: number = rise - OPENING * Math.PI / 180;
  return {
    half: width / 2, long, rim: BLADE[own] * width / 2, tip, root: read(sellion), alare: place(width / 2, WING[0] * long, WING[1] * long), slope: sin / cos, out: [0, -cos, sin], place,
    nostril: {
      left: width * (COLUMELLA[own] / 2 + 0.5 - BLADE[own]) / 2, ahead: middle, length, breadth, turned,
      // An underside that lies as flat as the opening already carries it as it is.
      rear: middle - deep, tilt: Math.max(0, AutoMovieGeometryMath.sin(fall) / AutoMovieGeometryMath.cos(fall)),
    },
    skin: (left, out) => {
      let ahead: number = 0;
      for (let round: number = 0; round < ROUNDS; ++round) {
        const [, up, forward]: AutoMovieVector3Tuple = place(left, ahead, out);
        const step: number = (front(left, up) - forward) / cos;
        ahead += step;
        if (Math.abs(step) < SEEN) break;
      }
      return ahead;
    },
  };
}
/** The rear end of the opening stays this share of that way before the subnasale, where the upper lip begins. */
const SILL: number = 0.05;
/**
 * An opening that the person does not state is at most so long from end to end, a share of that way, so that a broad and flat nose keeps
 * the wall between the nostril and the front of its tip. A stated one stays as stated.
 */
const ROOM: number = 0.485;
/**
 * Degrees by which the opening rises forward. The angle of the lip is read to the columella, and the opening beside it lies flatter, or
 * one would look into it from the front. ESTIMATE: between the 1 to 19 degrees that surveys of the nostril's axis give.
 */
const OPENING: number = 15;
/** Steps that look for the skin of the face along the underside. Each leaves less than half of the error before it. */
const ROUNDS: number = 5;

/** A step in millimetres that nobody sees ends them. */
const SEEN: number = 1e-3;
