import type { IAutoMovieBodyMeasure, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface ITravelInput {
  readonly part: Extract<IHumanAction.Part, { type: "travel" }>;
  /** Shared walking span when the route leaves cadence to the group. */
  readonly seconds?: number;
  readonly entry: IAutoMovieRigidTransform;
  readonly measure?: Partial<Pick<IAutoMovieBodyMeasure, "hipHeight" | "stature" | "thigh" | "shank">>;
}
