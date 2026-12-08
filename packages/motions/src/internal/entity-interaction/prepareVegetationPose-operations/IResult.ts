import {
  AutoMovieEngineWind,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

export type IResult<Link extends string, Refusal extends string = never> =
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
  | IAutoMovieEngineRefusal<
      AutoMovieEngineWind.RefusalKind | "hinge" | "clock" | Refusal
    >;
