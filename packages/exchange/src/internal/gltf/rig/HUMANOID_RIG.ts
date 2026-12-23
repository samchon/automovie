import { AutoMovieHumanoidBoneParents } from "@automovie/human";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAutoMovieJointRig } from "../../../motion/IAutoMovieJointRig";
import { HUMANOID_NAME_TABLES } from "./HUMANOID_NAME_TABLES";
import { REQUIRED_HUMANOID_BONES } from "./REQUIRED_HUMANOID_BONES";
import { canonicalBoneName } from "./canonicalBoneName";

/** The human body as one rig among any others. */
export const HUMANOID_RIG: IAutoMovieJointRig<AutoMovieHumanoidBone> = {
  parents: AutoMovieHumanoidBoneParents,
  main: REQUIRED_HUMANOID_BONES,
  namings: HUMANOID_NAME_TABLES,
  canonicalize: canonicalBoneName,
};
