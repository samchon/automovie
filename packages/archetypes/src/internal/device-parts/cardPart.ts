import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { extrudedPart } from "./extrudedPart";
import { roundedOutline } from "./roundedOutline";

/**
 * A plastic card with rounded corners, drawn upright and centred: its long side
 * along X, its short side along Y and its thickness along Z.
 *
 * @param id The part's id.
 * @param width Its long side.
 * @param height Its short side.
 * @param thickness Its thickness.
 * @param corner The radius of its corners, of its short side.
 * @param color Its flat colour.
 * @returns The declared part.
 */
export function cardPart<D extends string>(
  id: string,
  width: Bind<D>,
  height: Bind<D>,
  thickness: Bind<D>,
  corner: number,
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return extrudedPart(
    id,
    roundedOutline(width, height, scaled(corner, height)),
    thickness,
    color,
  );
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
