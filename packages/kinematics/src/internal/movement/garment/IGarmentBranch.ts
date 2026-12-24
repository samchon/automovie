import type {
  AutoMoviePhysicsGarmentMotion as Garment,
  AutoMoviePhysicsSoftBody as Soft,
} from "@automovie/physics";

import type { IReplayInput } from "../../playback/IReplayInput";
import type { IGarmentKey } from "./IGarmentKey";

/** A garment as a movement shows it. */
export interface IGarmentBranch {
  readonly keys: readonly IGarmentKey[];
  /** What was solved again for them. Null while the staged history stands. */
  readonly solved: IGarmentBranch.ISolved | null;
}
export namespace IGarmentBranch {
  export interface ISolved {
    readonly input: IReplayInput;
    readonly below: readonly Garment.ILayer[];
    readonly history: Soft.IHistory | Garment.IHistory;
  }
}
