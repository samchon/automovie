import type {
  IAutoMovieBodyMeasure,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IClimbInput {
  readonly part: Extract<IHumanAction.Part, { type: "stepClimb" }>;
  readonly entry: IAutoMovieRigidTransform;
  measure(name: keyof IAutoMovieBodyMeasure): number | undefined;
}
