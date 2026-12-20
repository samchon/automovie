import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { IHullSection } from "./IHullSection";
import { around } from "./around";

/** A hull's wall, open at the top: two sides, two chines and a flat bottom. */
export function declareHullWall(
  id: string,
  color: string,
  sections: readonly IHullSection[],
): IAutoMovieModelElement;
export function declareHullWall<D extends string>(
  id: string,
  color: string,
  sections: readonly IAutoMovieModelDeclaration.IBind<IHullSection, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>;
export function declareHullWall<D extends string>(
  id: string,
  color: string,
  sections: readonly IAutoMovieModelDeclaration.IBind<IHullSection, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return {
    id,
    shape: {
      type: "loft",
      outer: sections.map(({ z, outer }) => around<D>(z, outer)),
      inner: sections.map(({ z, inner }) => around<D>(z, inner)),
    },
    color,
  };
}
