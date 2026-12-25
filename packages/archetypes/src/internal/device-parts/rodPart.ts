import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A straight round bar between two points of the model's own frame, its local
 * `+Y` from the first to the second.
 *
 * @param id The part's id.
 * @param radius Its radius.
 * @param from Its first end; an axis left out is zero.
 * @param to Its second end; an axis left out is zero.
 * @param color Its flat colour.
 * @param round Whether both ends are hemispheres beyond the two points.
 * @returns The declared part.
 */
export function rodPart<D extends string>(
  id: string,
  radius: Bind<D>,
  from: Point<D>,
  to: Point<D>,
  color: string,
  round: boolean,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return {
    id,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: from },
      to: { part: null, offset: to },
      round,
    },
    color,
  };
}
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

type Point<D extends string> = IAutoMovieModelDeclaration.IBind<
  Partial<IAutoMovieVector3>,
  D
>;
