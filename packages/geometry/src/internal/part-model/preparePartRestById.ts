import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";

/** Build the part-id to rest-transform index used by line anchors. */
export function preparePartRestById(
  parts: readonly IAutoMovieModelPart[],
): Map<string, IAutoMovieTransform> {
  return new Map(
    parts.map((part) => [part.id, part.transform ?? identity()]),
  );
}
