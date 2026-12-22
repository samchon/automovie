import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieAngleRange, IAutoMovieJointConstraint } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/** Read how many degrees a joint can twist from one end of its range to the other. A joint without a range goes all the way round. */
export function twistSpan(rig: IRig, bone: AutoMovieHumanoidBone): number {
  const own: IAutoMovieJointConstraint | null = rig.skeleton?.bones.find((item): boolean => item.bone === bone)?.constraint ?? null;
  const range: IAutoMovieAngleRange | null | undefined = (rig.human ? Rom.readJointRomConstraint(bone, own) : own)?.twist;
  return range ? range.max - range.min : 360;
}
