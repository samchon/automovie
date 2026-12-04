import type {
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
  IAutoMovieSecondaryChainCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/*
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
): prepareProjectSecondaryCollider.ProjectSecondaryCollider {
  if (collider.type === "capsule") return prepareCapsule(collider);
  if (collider.type === "plane") {
    const { normal, point } = collider;
    const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, -1);
    return (radius, base, length, tip) =>
      cap(
        base,
        length,
        tip,
        inward,
        (AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(base, point),
          normal,
        ) -
          radius) /
          length,
      );
  }
  const { radius: colliderRadius, centre } = collider;
  return (radius, base, length, tip) => {
    const reach: number = colliderRadius + radius;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      centre,
      base,
    );
    const gap: number = AutoMovieEngineVector3.length(toward);
    // A base at the centre lies at one depth in every direction.
    if (gap === 0) return tip;
    return cap(
      base,
      length,
      tip,
      AutoMovieEngineVector3.scale(toward, 1 / gap),
      (gap * gap + length * length - reach * reach) / (2 * length * gap),
    );
  };
}

export namespace prepareProjectSecondaryCollider {
  /** Move a tip on its segment's length sphere using this collider. */
  export type ProjectSecondaryCollider = (
    radius: number,
    base: IAutoMovieVector3,
    length: number,
    tip: IAutoMovieVector3,
  ) => IAutoMovieVector3;
}

/*
 * The tip moved onto the rim of the cap `direction · inward > rim` of the
 * length sphere, when it lies inside the cap.
 */
function cap(
  base: IAutoMovieVector3,
  length: number,
  tip: IAutoMovieVector3,
  inward: IAutoMovieVector3,
  rim: number,
): IAutoMovieVector3 {
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(tip, base),
  );
  const along: number = AutoMovieEngineVector3.dot(direction, inward);
  if (along <= rim) return tip;
  if (rim <= -1) return AutoMovieEngineVector3.addScaled(base, inward, -length);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    direction,
    AutoMovieEngineVector3.scale(inward, along),
  );
  const side: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(across) === 0
      ? perpendicular(inward)
      : AutoMovieEngineVector3.normalize(across);
  return AutoMovieEngineVector3.add(
    base,
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(inward, rim * length),
      AutoMovieEngineVector3.scale(side, Math.sqrt(1 - rim * rim) * length),
    ),
  );
}

/*
 * The tip turned out of a capsule on the arc toward the length sphere's point
 * straight away from the capsule's axis.
 */
function prepareCapsule({
  from,
  to,
  radius: colliderRadius,
}: IAutoMovieSecondaryChainCapsule): prepareProjectSecondaryCollider.ProjectSecondaryCollider {
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    to,
    from,
  );
  const nearest: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareNearest(from, direction);
  const sideways: IAutoMovieVector3 = perpendicular(direction);
  return (radius, base, length, tip) => {
    const reach: number = colliderRadius + radius;
    const depth = (point: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.distance(point, nearest(point)) - reach;
    const inside: number = depth(tip);
    if (inside >= 0) return tip;
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      base,
      nearest(base),
    );
    const away: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(outward) === 0
        ? sideways
        : AutoMovieEngineVector3.normalize(outward);
    const escape: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      base,
      away,
      length,
    );
    const outside: number = depth(escape);
    if (outside < 0) return outside > inside ? escape : tip;

    const start: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(tip, base),
    );
    const turn: IAutoMovieVector3 = AutoMovieEngineVector3.cross(start, away);
    const sine: number = AutoMovieEngineVector3.length(turn);
    const degrees: number =
      Math.atan2(sine, AutoMovieEngineVector3.dot(start, away)) *
      (180 / Math.PI);
    // An exactly opposite start turns about any axis normal to it.
    const axis: IAutoMovieVector3 = sine === 0 ? perpendicular(away) : turn;
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const point = (ratio: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.addScaled(
        base,
        AutoMovieEngineQuaternion.rotateVector(about(ratio * degrees), start),
        length,
      );
    // Halving keeps the clear end; a false-position root search returns its last
    // evaluation, which may lie on the penetrating side.
    let low: number = 0;
    let high: number = 1;
    for (let k: number = 0; k < HALVINGS; ++k) {
      const middle: number = (low + high) / 2;
      if (depth(point(middle)) >= 0) high = middle;
      else low = middle;
    }
    return point(high);
  };
}

/*
 * A reader of the point of a segment nearest a point.
 */
function prepareNearest(
  from: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const span: number = AutoMovieEngineVector3.dot(axis, axis);
  if (span === 0) return (): IAutoMovieVector3 => from;
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const ratio: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(point, from),
        axis,
      ) / span;
    return AutoMovieEngineVector3.addScaled(
      from,
      axis,
      Math.min(1, Math.max(0, ratio)),
    );
  };
}

/*
 * A fixed unit direction normal to a nonzero direction.
 */
function perpendicular(direction: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(
      direction,
      Math.abs(AutoMovieEngineVector3.normalize(direction).x) < 0.9
        ? { x: 1, y: 0, z: 0 }
        : { x: 0, y: 1, z: 0 },
    ),
  );
}

/*
 * Halvings of the capsule's escape arc: the arc's share falls below binary64's
 * resolution of one.
 */
const HALVINGS: number = 53;
