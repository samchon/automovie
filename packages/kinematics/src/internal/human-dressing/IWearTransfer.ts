import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IWearTransfer {
  readonly previous: Reader.ICustody;
  /** Optional refined wrist-to-prop initial custody frame when solved over a declared affordance manifold. */
  readonly refinedFrame?: Frame;
  readonly pickup?: Reader.ICustody;
  readonly worn: Reader.ICustody;
  readonly grip?: Reader.IContact;
  readonly bearing: Reader.IContact;
  readonly arms: readonly IGoalTrack[];
}
