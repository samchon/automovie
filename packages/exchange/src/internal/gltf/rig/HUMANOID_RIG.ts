import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAutoMovieJointRig } from "../../../motion/IAutoMovieJointRig";
import { HUMANOID_BONES } from "./HUMANOID_BONES";
import { HUMANOID_NAME_TABLES } from "./HUMANOID_NAME_TABLES";
import { REQUIRED_HUMANOID_BONES } from "./REQUIRED_HUMANOID_BONES";
import { canonicalBoneName } from "./canonicalBoneName";

/** The slots of a VRM humanoid as one rig among any others. */
export const HUMANOID_RIG: IAutoMovieJointRig<AutoMovieHumanoidBone> = {
  parents: HUMANOID_BONES,
  main: REQUIRED_HUMANOID_BONES,
  namings: HUMANOID_NAME_TABLES,
  canonicalize: canonicalBoneName,
};
