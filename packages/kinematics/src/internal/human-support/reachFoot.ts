import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Turn a foot about its sole until the straight leg reaches the hip.
 *
 * The heel rises about the ball behind the hip, and the toes rise about the heel
 * ahead of it. The ankle turns on a circle about the kept point. Its distance
 * from the hip is the reach where A cos(t) + B sin(t) = C, the subproblem of
 * ik-geo a3a1675e1f01 matlab/+subproblem/sp_4.m:26-50. Out of reach the foot
 * turns to the nearest point of the circle.
 *
 * @reference Perry and Burnfield, "Gait Analysis", 2010, ch. 3, the heel and forefoot rockers.
 */
export function reachFoot(
  hip: Vector,
  foot: Frame,
  sole: { readonly heel?: Vector; readonly ball?: Vector },
  reach: number,
): Frame {
  const local: Vector = Q.rotateVector(
    Q.inverse(foot.rotation),
    V.subtract(hip, foot.position),
  );
  // A foot already turned still has the hip before or behind it along the floor.
  const forward: Vector = Q.rotateVector(foot.rotation, { x: 0, y: 0, z: 1 });
  const ahead: number = Math.sign(
    (hip.x - foot.position.x) * forward.x + (hip.z - foot.position.z) * forward.z,
  );
  const kept: Vector | undefined = ahead > 0 ? sole.ball : sole.heel;
  if (ahead === 0 || !kept) return foot;
  const h: Vector = V.subtract(local, kept);
  const a: number = -(h.y * kept.y +
    h.z * kept.z), b: number = h.y * kept.z -
    h.z * kept.y;
  const c: number = (V.dot(h, h) + V.dot(kept, kept) -
    reach * reach) / 2 +
    h.x * kept.x;
  if (a >= c) return foot;
  const turn: number = Math.atan2(b, a) -
    ahead * Math.acos(Math.min(1, c / Math.hypot(a, b)));
  if (!(turn * ahead > 0)) return foot;
  const rotation = Q.multiply(
    foot.rotation,
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(turn / Q.DEG2RAD),
  );
  return {
    rotation,
    position: V.add(
      foot.position,
      V.subtract(
        Q.rotateVector(foot.rotation, kept),
        Q.rotateVector(rotation, kept),
      ),
    ),
  };
}
