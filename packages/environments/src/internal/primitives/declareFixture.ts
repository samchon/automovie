import type { IAutoMovieEnvironmentPiece } from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { asPartUse } from "./asPartUse";

export function declareFixture(
  props: AutoMovieEnvironmentFixture.IProps,
): IAutoMovieEnvironmentPiece {
  const { model, ...piece } = props;
  return {
    ...piece,
    model: asPartUse(model),
    prop: piece.prop ?? {},
  };
}
