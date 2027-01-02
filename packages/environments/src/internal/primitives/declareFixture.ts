import type { IAutoMovieEnvironmentPiece } from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { asPartUse } from "./asPartUse";

export function declareFixture(
  props: AutoMovieEnvironmentFixture.IProps,
): IAutoMovieEnvironmentPiece {
  const { model, ...piece } = props;
  const source: unknown = model;
  return {
    ...piece,
    model: (source === null || source === undefined ? source : asPartUse(model)) as IAutoMovieEnvironmentPiece["model"],
    prop: piece.prop ?? {},
  };
}
