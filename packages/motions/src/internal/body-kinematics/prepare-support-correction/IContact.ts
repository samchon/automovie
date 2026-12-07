import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  prepareHumanSupportPatch,
} from "../../support-balance-audit/prepareHumanSupportPatch";

/**
 * A contact window of the correction: whether it lasts at a ratio of the plan,
 * whether it bears, the bones of the limb it lets move and its target on posed
 * bones.
 */
export interface IContact {
  contact: IAutoMovieMotionHumanContactWindow;
  patch: ReturnType<typeof prepareHumanSupportPatch>;
  open: (ratio: number) => boolean;
  bears: boolean;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  limb: readonly AutoMovieHumanoidBone[];
  target: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget;
}
