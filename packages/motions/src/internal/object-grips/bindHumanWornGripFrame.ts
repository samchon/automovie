import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanGripFrame } from "./IHumanGripFrame";

/** Read a worn attachment from its canonical bone slot. */
export function bindHumanWornGripFrame(bone: AutoMovieHumanoidBone): IHumanGripFrame {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return {
    index,
    frame: (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => {
      const { worldPosition, worldRotation } = bones[index]!;
      return {
        position: { ...worldPosition },
        rotation: { ...worldRotation },
      };
    },
  };
}
