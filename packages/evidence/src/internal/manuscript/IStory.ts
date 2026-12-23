import type { IContractLocation } from "../IContractLocation";
import type { IStoryLayer } from "./IStoryLayer";

/** A production's story layers in their order of work. */
export interface IStory extends IContractLocation {
  /** The layers this production authors. */
  layers: IStoryLayer[];

  /**
   * Whether answers stand in mirrored files under
   * `docs/evidence/construction` and name their targets from `docs/body`.
   * Otherwise they stand in the authored files and name their targets from the
   * production's folder.
   */
  detached: boolean;
}
