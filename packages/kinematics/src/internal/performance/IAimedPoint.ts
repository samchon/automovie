import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerModel as Model,
} from "@automovie/interface";

/** One end of a reach that the clock can measure before the action is placed. */
export type IAimedPoint =
  | { readonly type: "world"; readonly frame: Frame }
  | { readonly type: "prop"; readonly entity: string; readonly site?: string }
  | { readonly type: "own"; readonly site: Model.IHumanoidSite["site"] };
