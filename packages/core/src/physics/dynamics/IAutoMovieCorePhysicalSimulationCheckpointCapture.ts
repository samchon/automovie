import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicsCache,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdWorld } from "../solver/AutoMovieCoreXpbdWorld";
import type { IAutoMovieCorePhysicalBinding } from "../constraint/IAutoMovieCorePhysicalBinding";

/** The data the solver keeps at one completed fixed step. */
export interface IAutoMovieCorePhysicalSimulationCheckpointCapture {
  /** Cache that receives the world, controller and balance snapshots. */
  cache: IAutoMoviePhysicsCache;
  /** Native world after the completed step. */
  world: AutoMovieCoreXpbdWorld;
  /** Binding data copied into the controller snapshot. */
  bound: Pick<
    IAutoMovieCorePhysicalBinding,
    | "ids"
    | "bones"
    | "segments"
    | "released"
    | "contactReleaseOrder"
    | "planned"
    | "supportPlanned"
    | "contactTargets"
    | "handoffs"
    | "settled"
    | "still"
  > &
    Partial<Pick<IAutoMovieCorePhysicalBinding, "spans">>;
  /** Open contact episodes. */
  active: readonly IAutoMovieContactReceipt[];
  /** Completed fixed step that keys the snapshots. */
  step: number;
}
