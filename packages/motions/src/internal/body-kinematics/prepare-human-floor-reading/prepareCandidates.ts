import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICandidate } from "./ICandidate";
import type { ICandidatesShape } from "./ICandidatesShape";

/**
 * Prepare a collider's support candidates: the points its lowest point is
 * the least of, each with how far below it the collider reaches. A collider's
 * lowest height is the least of theirs, so each is a smooth function of the
 * posture where their least is not: a shank lying flat has two, its knee end
 * and its ankle end, and the one lowest turns from one to the other as the leg
 * turns. Centre and rotation are the same freshly composed shape frame already
 * consumed by the bounds owner, so no transform is applied twice. Hull vertices
 * are transferred by that owner; this reader visits sphere, capsule and box
 * points in the original end/corner order.
 */
export function prepareCandidates(
  shape: Exclude<
    IAutoMoviePhysicalShape,
    ICandidatesShape
  >,
): (
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => ICandidate[] {
  if (shape.kind === "sphere") {
    const lift: number = shape.radius;
    return (centre: IAutoMovieVector3): ICandidate[] => [
      { point: centre, lift },
    ];
  }
  const local: ICandidate[] = [];
  if (shape.kind === "capsule")
    for (let end: number = -1; end <= 1; end += 2)
      local.push({
        point: { x: 0, y: end * shape.halfLength, z: 0 },
        lift: shape.radius,
      });
  else
    for (let x: number = -1; x <= 1; x += 2)
      for (let y: number = -1; y <= 1; y += 2)
        for (let z: number = -1; z <= 1; z += 2)
          local.push({
            point: {
              x: x * shape.halfExtents.x,
              y: y * shape.halfExtents.y,
              z: z * shape.halfExtents.z,
            },
            lift: 0,
          });
  const count: number = local.length;
  return (
    centre: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): ICandidate[] => {
    const out: ICandidate[] = new Array<ICandidate>(count);
    const cx: number = centre.x;
    const cy: number = centre.y;
    const cz: number = centre.z;
    for (let i: number = 0; i < count; ++i) {
      const entry: ICandidate = local[i]!;
      const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      AutoMovieEngineQuaternion.rotateVectorInto(rotation, entry.point, point);
      point.x = cx + point.x;
      point.y = cy + point.y;
      point.z = cz + point.z;
      out[i] = { point, lift: entry.lift };
    }
    return out;
  };
}
