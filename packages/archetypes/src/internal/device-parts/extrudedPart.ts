import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

/**
 * A plate cut from its outline in local X and Y with openings through its whole
 * depth along local Z, on which it is centred. Laid level by a turn of 90
 * degrees about X, its outline's `+Y` is the model's `+Z`.
 *
 * @param id The part's id.
 * @param outer Its outline.
 * @param depth Its thickness.
 * @param color Its flat colour.
 * @param holes Its openings, apart from each other and inside the outline.
 * @returns The declared part.
 */
export function extrudedPart<D extends string>(
  id: string,
  outer: Ring<D>,
  depth: Bind<D>,
  color: string,
  holes: readonly Ring<D>[] = [],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return { id, shape: { type: "extrusion", outer, holes, depth }, color };
}
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

type Ring<D extends string> = readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>[];
