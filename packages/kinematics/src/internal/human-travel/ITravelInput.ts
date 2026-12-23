import type {
  IAutoMovieBodyMeasure,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface ITravelInput {
  readonly part: Extract<IHumanAction.Part, { type: "travel" }>;
  /** Shared walking span when the route leaves cadence to the group. */
  readonly seconds?: number;
  readonly entry: IAutoMovieRigidTransform;
  readonly measure?: Partial<Pick<IAutoMovieBodyMeasure, "hipHeight" | "stature" | "thigh" | "shank" | "heel" | "footLength" | "upperArm" | "forearm">>;
  readonly resolved?: {
    /** World point and optional upright orientation of a person, prop, site or root target. */
    readonly target?: { readonly position: IAutoMovieVector3; readonly rotation?: IAutoMovieQuaternion };
    /** Horizontal anterior offset of the walker's sternum ahead of the root origin, metres. */
    readonly sternum?: number;
    /** False when a tracked target moves after the route opens. */
    readonly stationary?: boolean;
  };
  /** True when the route drives one phase of a multi-phase action that remains positive-duration at zero steps. */
  readonly allowStationary?: boolean;
}
