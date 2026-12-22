import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieJointPose, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IClosingDigit } from "./IClosingDigit";
import type { IClosingObstacle } from "./IClosingObstacle";
import { linkPose } from "./linkPose";

/**
 * The way of a finger that hooks another one: the knuckle stays straight and the
 * two joints beyond it bend, as in the hook grip (Napier, "The prehensile movements
 * of the human hand", Journal of Bone and Joint Surgery 38B, 1956, 902-913).
 *
 * The other finger lies across the bend. It touches the first segment from below,
 * and it is as far from the middle joint as the second segment needs to stand
 * upright against it.
 *
 * @param radius The radius of the other finger, in metres.
 */
export function fingerHook(digit: IClosingDigit, radius: number): {
  readonly way: readonly (readonly IAutoMovieJointPose[])[];
  readonly hung: IClosingObstacle;
} {
  const { links, place } = digit;
  const straight: readonly IAutoMovieJointPose[] = links.map((link) => linkPose(link, 0));
  const bent: readonly IAutoMovieJointPose[] = links.map((link, i) => linkPose(link, i === 0 ? 0 : link.flexion.max));
  const [base, joint] = place(straight)[0]!;
  const along: Vector = V.normalize(V.subtract(joint, base));
  const [, tip] = place(bent)[1]!;
  const bend: Vector = V.subtract(tip, joint);
  const inside: Vector = V.normalize(V.addScaled(bend, along, -V.dot(bend, along)));
  const centre: Vector = V.addScaled(V.addScaled(joint, along, -(radius + links[1]!.radius)), inside, radius + links[0]!.radius);
  // The finger is longer than the hook is wide.
  const across: Vector = V.scale(V.cross(along, inside), radius + links[0]!.radius);
  const ends: readonly [Vector, Vector] = [V.subtract(centre, across), V.add(centre, across)];
  return { way: [straight, bent], hung: {
    flesh: true, meets: () => true,
    distance: (a, b) => Math3.segmentSegmentDistance(a, b, ...ends) - radius,
  } };
}
