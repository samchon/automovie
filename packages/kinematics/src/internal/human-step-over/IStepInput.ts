import type {
  IAutoMovieBodyMeasure,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IStepInput {
  readonly part: Extract<IHumanAction.Part, { type: "stepOver" }>;
  readonly entry: IAutoMovieRigidTransform;
  readonly measure: Pick<IAutoMovieBodyMeasure, "hipHeight" | "heel" | "footLength" | "thigh" | "shank">;
  // Fixed ledge and centre of its rectangular top in world metres.
  readonly edge: IAutoMovieRigidTransform;
  readonly top: IAutoMovieRigidTransform;
  readonly needsTiming?: boolean;
}
