import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieSecondaryChain,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ProjectSecondaryCollider } from "./prepare-project-secondary-collider/ProjectSecondaryCollider";
import { cap } from "./prepare-project-secondary-collider/cap";
import { prepareCapsule } from "./prepare-project-secondary-collider/prepareCapsule";

const dot = AutoMovieGeometryVector3.dot;
const magnitude = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * A segment's tip moved out of one collider over the sphere of the segment's
 * length about its base, so the segment keeps its length while it clears.
 *
 * Godot's spring bone pushes a tip out of a collider along the collider's own
 * normal and then restores the length, which can carry it back in
 * (Godot 7c97c297793ce4711679491d34693a5719a79ebe,
 * scene/3d/spring_bone_simulator_3d.cpp, MIT). Here the push is taken on the
 * length sphere itself. A sphere or a plane meets that sphere in a cap, so the
 * nearest clear point is on the cap's rim along the great circle through the
 * tip and the cap's centre, in closed form. A capsule meets it in no cap; the
 * tip turns on the great circle toward the point straight away from the
 * axis's point nearest the base, which a convex collider never holds while the
 * base is outside it (the supporting plane at that nearest point separates
 * them), and the rim crossing on that arc is bracketed by halving, keeping the
 * clear end, so the result is clear to within the halving's resolution of the
 * arc. The result depends only on this second's tip, base and collider.
 *
 * Where no direction of the length sphere clears the collider, the least deep
 * point the construction reaches is returned.
 */
export function prepareProjectSecondaryCollider(
  collider: IAutoMovieSecondaryChain.ICollider,
): ProjectSecondaryCollider {
  if (collider.type === "capsule") return prepareCapsule(collider);
  if (collider.type === "plane") {
    const { normal, point } = collider;
    const inward: IAutoMovieVector3 = scale(normal, -1);
    return (radius, base, length, tip) =>
      cap(
        base,
        length,
        tip,
        inward,
        (dot(
          subtract(base, point),
          normal,
        ) -
          radius) /
          length,
      );
  }
  const { radius: colliderRadius, centre } = collider;
  return (radius, base, length, tip) => {
    const reach: number = colliderRadius + radius;
    const toward: IAutoMovieVector3 = subtract(centre, base);
    const gap: number = magnitude(toward);
    // A base at the centre lies at one depth in every direction.
    if (gap === 0) return tip;
    return cap(
      base,
      length,
      tip,
      scale(toward, 1 / gap),
      (gap * gap + length * length - reach * reach) / (2 * length * gap),
    );
  };
}
