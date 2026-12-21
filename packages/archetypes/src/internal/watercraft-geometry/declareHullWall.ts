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
): IAutoMovieModelElement[];
export function declareHullWall<D extends string>(
  id: string,
  color: string,
  sections: readonly IAutoMovieModelDeclaration.IBind<IHullSection, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
export function declareHullWall<D extends string>(
  id: string,
  color: string,
  sections: readonly IAutoMovieModelDeclaration.IBind<IHullSection, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  const outer = sections.map(({ z, outer: corners }) => around<D>(z, corners));
  const inner = sections.map(({ z, inner: corners }) => around<D>(z, corners));
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] = [];
  for (let row: number = 1; row < outer.length; ++row) {
    const oPrev = outer[row - 1]!;
    const oCurr = outer[row]!;
    const iPrev = inner[row - 1]!;
    const iCurr = inner[row]!;
    for (let i: number = 0; i < oPrev.length - 1; ++i) {
      const j: number = i + 1;
      parts.push(
        {
          id: `${id}-${row}-${i}-a`,
          shape: {
            type: "convex",
            points: [
              oPrev[i]!,
              oPrev[j]!,
              oCurr[j]!,
              iPrev[i]!,
              iPrev[j]!,
              iCurr[j]!,
            ],
          },
          color,
        },
        {
          id: `${id}-${row}-${i}-b`,
          shape: {
            type: "convex",
            points: [
              oPrev[i]!,
              oCurr[j]!,
              oCurr[i]!,
              iPrev[i]!,
              iCurr[j]!,
              iCurr[i]!,
            ],
          },
          color,
        },
      );
    }
  }
  return parts;
}
