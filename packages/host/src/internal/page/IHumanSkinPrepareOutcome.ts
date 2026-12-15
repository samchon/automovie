import { type IHumanSkinPrepareBuildFailure } from "./IHumanSkinPrepareBuildFailure";
import { type IHumanSkinPreparedArchive } from "./IHumanSkinPreparedArchive";
import { type IHumanSkinPrepareRunFailure } from "./IHumanSkinPrepareRunFailure";

/** The terminal outcome of one Node-side skin preparation. */
export type IHumanSkinPrepareOutcome =
  | IHumanSkinPreparedArchive
  | IHumanSkinPrepareBuildFailure
  | IHumanSkinPrepareRunFailure;
