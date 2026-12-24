import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * An open tube along local `+Y` from its rear end at zero: a breech-loader's
 * barrel, bored through, or the fore-end round one.
 *
 * Its even sides put a corner on each side of the gun, so its width is that of
 * its radius.
 *
 * @param outer Its outside radius.
 * @param inner The bore's radius.
 */
export function declareOpenBarrel<D extends string>(
  id: string,
  color: string,
  outer: Bind<D>,
  inner: Bind<D>,
  length: Bind<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return {
    id,
    color,
    shape: {
      type: "tube",
      segments: 24,
      stations: [
        { y: 0, outer, inner },
        { y: length, outer, inner },
      ],
    },
  };
}
