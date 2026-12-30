import type { IAutoMovieEnvironmentPiece } from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";

export function declareFixture(
  props: AutoMovieEnvironmentFixture.IProps,
): IAutoMovieEnvironmentPiece {
  const { model, ...piece } = props;
  return {
    ...piece,
    model: model && "part" in model ? model : { part: model },
    prop: piece.prop ?? {},
  };
}
