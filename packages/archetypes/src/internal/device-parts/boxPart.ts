import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/** A solid box of the three sizes in one colour, centred on its origin. */
export function boxPart<D extends string>(
  id: string,
  width: Bind<D>,
  height: Bind<D>,
  depth: Bind<D>,
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return { id, shape: { type: "box", width, height, depth }, color };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
