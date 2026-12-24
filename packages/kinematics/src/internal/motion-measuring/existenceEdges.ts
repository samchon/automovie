import type { IAutoMovieStagedBody } from "@automovie/interface";

/** Every second at which a body begins or ceases to exist. */
export function existenceEdges(body: IAutoMovieStagedBody): readonly number[] {
  return body.exists.flatMap(({ start, end }) => [start, end]);
}
