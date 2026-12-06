import type {
  AutoMovieHumanoidBone,
  IAutoMovieCreateBoneMotion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import { subtract } from "../vectors/vector3/subtract";
import type { IBoneMotion } from "./IBoneMotion";

/**
 * Build each bone's rigid motion from rest to pose, the transform a point or a
 * direction fixed in that bone undergoes.
 *
 * Bone `b` carries a point `p` to `P_b + Q_b R_b^-1 (p - O_b)`, with rest
 * origin `O_b` and rotation `R_b` and posed origin `P_b` and rotation `Q_b` in
 * model space, the rigid transform `skinMesh` applies per joint.
 * Directions take the rotation `Q_b R_b^-1` alone.
 * Parameter props.rest: Bones at rest, from `resolvePose` of an empty pose.
 * Parameter props.posed: The same bones in the pose.
 * Returns: A lookup giving a bone's rotation and point map.
 * Error from the lookup when a bone is missing from either list.
 */
export function createBoneMotion(
  props: IAutoMovieCreateBoneMotion.IProps,
): (bone: AutoMovieHumanoidBone) => IBoneMotion {
  const rest: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    props.rest.map(
      (
        b: IAutoMovieResolvedBone,
      ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [b.bone, b],
    ),
  );
  // Every bone posed and at rest moves by one rotation, fixed by the two
  // poses, so preparation computes each once for all later reads.
  const motions: Map<AutoMovieHumanoidBone, IBoneMotion> =
    new Map();
  for (const p of props.posed) {
    const r: IAutoMovieResolvedBone | undefined = rest.get(p.bone);
    if (r === undefined) continue;
    const q: IAutoMovieQuaternion = normalize(
      multiply(p.worldRotation, inverse(r.worldRotation)),
    );
    motions.set(p.bone, {
      rotation: q,
      apply: (point: IAutoMovieVector3): IAutoMovieVector3 =>
        add(p.worldPosition, rotateVector(q, subtract(point, r.worldPosition))),
    });
  }
  return (bone: AutoMovieHumanoidBone): IBoneMotion => {
    const motion: IBoneMotion | undefined = motions.get(bone);
    if (motion === undefined)
      throw new Error(`bone ${bone} is missing from the rest or posed bones`);
    return motion;
  };
}
