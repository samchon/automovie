import type fs from "node:fs";

import type { IContractLocation } from "../IContractLocation";
import type { createContractRoot } from "../contracts/createContractRoot";
import type { IStoryLayer } from "./IStoryLayer";

/** A production's story layers in their order of work. */
export interface IStory extends IContractLocation {
  /** The layers this production authors. */
  layers: IStoryLayer[];

  /** One configuration's layer order and last active discovery duty. */
  indices: ReadonlyMap<string, number>;
  lastEvidence: number;

  /** Listings and selection answers belong only to this compilation. */
  readDirectory(folder: string): fs.Dirent[];
  contractTree(scope: "shared" | "local"): ReturnType<typeof createContractRoot>;
  hasContract(file: string): boolean;
  presence: Map<string, boolean>;

  /**
   * Whether answers stand in mirrored files under
   * `docs/evidence/construction` and name their targets from `docs/body`.
   * Otherwise they stand in the authored files and name their targets from the
   * production's folder.
   */
  detached: boolean;
}
