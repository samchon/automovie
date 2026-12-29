import type {
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentPiece,
  IAutoMoviePart,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareFixture } from "../internal/primitives/declareFixture";

export namespace AutoMovieEnvironmentFixture {
  /** A filling keeps the port, site and control map of a supplied use. */
  export type Source = IAutoMoviePart | IAutoMoviePartUse | IAutoMovieCompilerReference<"part-model">;

  export interface IProps extends Omit<IAutoMovieEnvironmentPiece, "model"> {
    readonly model: Source;
  }

  /** Place a supplied part by its relation and publish it as a prop. */
  export function piece(props: IProps): IAutoMovieEnvironmentPiece {
    return declareFixture(props);
  }
}
