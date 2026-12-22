import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * A round solid about local Y from height zero to `height`, with the stated
 * outer radius and, when given, a bore of the inner radius.
 */
export function roundPart<D extends string>(
  id: string,
  radius: Bind<D>,
  height: Bind<D>,
  color: string,
  inner?: Bind<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return {
    id,
    shape: {
      type: "tube",
      segments: 24,
      stations: [
        { y: 0, outer: radius, inner },
        { y: height, outer: radius, inner },
      ],
    },
    color,
  };
}
