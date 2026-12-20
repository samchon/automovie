import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionResolve } from "./humanConicSectionResolve";

/** Build the engine's native conic chain from a field vector. */
export function humanConicSectionChain(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieViewChain.ISection {
  return AutoMovieGeometryViewChain.of(
    humanConicSectionResolve(values, layout).input,
  );
}
