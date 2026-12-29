import type {
  IAutoMovieEnvironmentEntryPlaced,
  IAutoMovieEnvironmentGroundPoint,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentTerrain,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareGround } from "../../internal/templates/declareGround";

export namespace AutoMovieEnvironmentGround {
  export interface ILandmark {
    readonly point: IAutoMovieEnvironmentGroundPoint;
    readonly content: IAutoMovieEnvironmentEntryPlaced["content"];
  }

  export interface IProps {
    readonly id: string;
    readonly terrain: Omit<IAutoMovieEnvironmentTerrain, "type" | "paths" | "amenities">;
    readonly paths: readonly IAutoMovieEnvironmentPath[];
    readonly landmarks: readonly ILandmark[];
  }

  /** Anchor landmarks on the finished ground beside the declared paths. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareGround(props);
  }
}
