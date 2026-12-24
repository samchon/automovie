import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A gun's tube along local `+Y` from its closed breech at zero to its muzzle, its
 * bore ending in a cone a quarter of its width deep.
 *
 * Thirty faces put the middle of one straight above the bore, where a vent leaves
 * the wall.
 *
 * @param outer Its outside radius.
 * @param bore The bore's diameter.
 * @param bottom The solid breech behind the bore's bottom.
 * @param length Its whole length.
 */
export function declareBoredTube<D extends string>(
  id: string,
  color: string,
  outer: Bind<D>,
  bore: Bind<D>,
  bottom: Bind<D>,
  length: Bind<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  const inner = scaled(0.5, bore);
  return {
    id,
    color,
    shape: {
      type: "tube",
      segments: 30,
      radii: "face",
      stations: [
        { y: 0, outer },
        { y: bottom, outer },
        { y: sum(bottom, scaled(0.25, bore)), outer, inner },
        { y: length, outer, inner },
      ],
    },
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
