import type { IAutoMovieBodyMeasure, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface ITravelInput {
  readonly part: Extract<IHumanAction.Part, { type: "travel" }>;
  readonly entry: IAutoMovieRigidTransform;
  readonly measure?: Partial<Pick<IAutoMovieBodyMeasure, "hipHeight" | "stature" | "thigh" | "shank">>;
}
