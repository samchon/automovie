import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanScalpCutRoot } from "./IHumanScalpCutRoot";

const DEGREE: number = Math.PI / 180;

/**
 * Lateral direction cosine of the parting from the cranial origin, on the
 * wearer's left (-Z). ESTIMATE styling convention: a side part roughly above
 * the lateral iris, about 3 cm from the midline on a 9 cm cranial radius.
 */
const PART: number = -Math.sin(20 * DEGREE);

/** Comb on the larger side: backward and 30 degrees toward the wearer's right. */
const MAJOR: AutoMovieVector3Tuple = [
  -Math.cos(30 * DEGREE),
  0,
  Math.sin(30 * DEGREE),
];

/** Comb on the smaller side: 60 degrees from backward toward the wearer's left. */
const MINOR: AutoMovieVector3Tuple = [
  -Math.cos(60 * DEGREE),
  0,
  -Math.sin(60 * DEGREE),
];

/**
 * Orient one root of the short cut: a longer top combed back from a side
 * parting, tapered back and sides.
 *
 * The contract fixes the taper ratio: the cut reaches a third of its longest
 * length at the nape and sides. The remaining shape is a styling convention,
 * not a measurement. The taper starts at half the hairline's polar extent and
 * eases cubically to the hairline. Its azimuthal weight `1 - max(0, cos a)^2`
 * is zero at the forehead and one from either side round the nape, with a
 * zero slope at the sides. The parting runs from the frontal hairline to the
 * vertex. Each side combs along its fixed direction projected into the local
 * tangent plane. The comb fades behind the vertex and toward the tapered
 * hairline, where growth follows the meridian away from the crown.
 *
 * @param azimuth Radians from anterior +X toward the wearer's right +Z.
 * @param radius Polar share of the hairline extent, zero at the crown.
 * @param polar Angle of the root's ray from +Y, radians.
 * @param normal Unit outward surface normal at the root.
 * @param meridian Unit tangent toward the crown at the root.
 */
export function orientHumanShortCut(
  azimuth: number,
  radius: number,
  polar: number,
  normal: AutoMovieVector3Tuple,
  meridian: AutoMovieVector3Tuple,
): IHumanScalpCutRoot {
  const front: number = Math.max(0, Math.cos(azimuth));
  const taper: number = ease(2 * radius - 1) * (1 - front * front);
  const sine: number = Math.sin(polar);
  const comb: AutoMovieVector3Tuple =
    sine * Math.sin(azimuth) > PART ? MAJOR : MINOR;
  const top: number = ease((sine * Math.cos(azimuth) + FADE) / (2 * FADE)) *
    (1 -
    taper);
  const down: AutoMovieVector3Tuple = Vector.scale(meridian, -1);
  const across: AutoMovieVector3Tuple | null = Vector.unit(
    Vector.sub(comb, Vector.scale(normal, Vector.dot(comb, normal))),
  );
  // A comb along the normal has no tangent direction; keep the meridian.
  const growth: AutoMovieVector3Tuple = across === null
    ? down
    : (Vector.unit(Vector.combine([[top, across], [1 - top, down]])) ?? down);
  return { tangent: Vector.scale(growth, -1), factor: 1 - (2 / 3) * taper };
}

/**
 * Half width of the anterior direction-cosine band where the combed top
 * gives way to the crown whorl. Behind it hair radiates down the meridians.
 */
const FADE: number = 0.15;

/** Cubic smoothstep of a share clamped to the unit interval. */
function ease(share: number): number {
  const t: number = Math.min(1, Math.max(0, share));
  return t * t * (3 - 2 * t);
}
