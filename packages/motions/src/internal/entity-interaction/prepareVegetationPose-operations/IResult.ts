import type { AutoMovieCoreWind } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";

export type IResult<Link extends string, Refusal extends string = never> =
  AutoMovieMotionProp.IRootResult<Link, AutoMovieCoreWind.RefusalKind | "hinge" | "clock" | Refusal>;
