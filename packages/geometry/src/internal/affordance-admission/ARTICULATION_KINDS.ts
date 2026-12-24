import type { AutoMovieModelJointKind } from "@automovie/interface";

import { JOINT_TRAITS } from "./JOINT_TRAITS";

/** The kinds of joints. */
export const ARTICULATION_KINDS: readonly AutoMovieModelJointKind[] =
  Object.keys(JOINT_TRAITS) as AutoMovieModelJointKind[];
