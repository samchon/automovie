import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/** These parts with one density, kilograms per cubic metre, except those that state one. */
export const ofDensity = <D extends string>(
  density: number,
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] =>
  parts.map((part) => ({ density, ...part }));
