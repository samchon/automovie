import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ILeggedPoseCarriedBody } from "./ILeggedPoseCarriedBody";
import type { ILeggedPoseGoal } from "./ILeggedPoseGoal";

/** The body at a second before its limbs and tail are posed. */
export interface ILeggedPoseCarried<Link extends string> {
  root: IAutoMovieRigidTransform;
  links: Partial<Record<Link, IAutoMovieQuaternion>>;
  body: ILeggedPoseCarriedBody<Link>;
  goals: ILeggedPoseGoal[];
  speed: number;
}
