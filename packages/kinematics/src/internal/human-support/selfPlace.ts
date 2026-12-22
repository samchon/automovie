import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ISelfHold } from "./ISelfHold";
import type { IStanceLive } from "./IStanceLive";

/** Read the world frame of the touched place on a body that touches itself. */
export function selfPlace({ on, place }: ISelfHold, { root, bones }: Pick<IStanceLive, "root" | "bones">): IAutoMovieRigidTransform {
  return Rigid.prepareCompose(Rigid.prepareCompose(root)(Rigid.bone(bones[Index[on]]!)))(place);
}
