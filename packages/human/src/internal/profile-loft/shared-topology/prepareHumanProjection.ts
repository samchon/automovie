import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { addressHumanCutSites } from "./addressHumanCutSites";

/** Separate the private operand key from the anatomical chart name. */
export function prepareHumanProjection(
  { tree, names }: ReturnType<typeof addressHumanCutSites>,
  mirror?: AutoMovieGeometryLoftAssembly.IPlane,
): ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareProjection> {
  const field = AutoMovieGeometryLoftAssembly.prepareProjection(tree, mirror, "columns");
  if (!names.size) return field;
  function decode<T extends { readonly part: string }>(value: T): T {
    const name = names.get(value.part);
    return name === undefined ? value : { ...value, part: name, placement: value.part };
  }
  // A clear reader is only available for a positive, isolated part.
  // No positive part was relabelled.
  return Object.assign((point: AutoMovieVector3Tuple) => decode(field(point)), {
    clear: field.clear,
    project(origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple) {
      const section = field.project(origin, axis);
      if (!section.boundaries.some((wall) => names.has(wall.part))) return section;
      return { ...section, boundaries: section.boundaries.map(decode) };
    },
  });
}
