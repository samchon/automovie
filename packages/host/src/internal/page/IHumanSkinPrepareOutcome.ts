import { type IHumanSkinPrepareBuildFailure } from "./IHumanSkinPrepareBuildFailure";
import { type IHumanSkinPrepareRunFailure } from "./IHumanSkinPrepareRunFailure";
import { type IHumanSkinPreparedArchive } from "./IHumanSkinPreparedArchive";

/** The terminal outcome of one Node-side skin preparation. */
export type IHumanSkinPrepareOutcome =
  | IHumanSkinPreparedArchive
  | IHumanSkinPrepareBuildFailure
  | IHumanSkinPrepareRunFailure;
