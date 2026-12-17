import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { ILiftStop } from "./ILiftStop";

/** What a lift's record is written from. */
export interface IBuildLiftEnvironmentProps extends Pick<
  AutoMovieArchetypeEnvironment.ILiftProps,
  "gap" | "landingDepth" | "rest"
> {
  /** The lift's scoped id and upright world frame. */
  context: IAutoMovieEnvironmentModule.IContext;

  /** The lift's own decided dimensions. */
  dimensions: IAutoMovieModelDimensions;

  /** The car's dimensions. */
  car: Readonly<Record<AutoMovieArchetypeElevator.Dimension, number>>;

  /** The stops from the lowest up. */
  stops: readonly ILiftStop[];
}
