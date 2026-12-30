import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A bar through rectangular sections square to local Y: a claw, a pick's arm or
 * the flat tip of a screwdriver.
 *
 * @param id The part's id.
 * @param sections Each section's height, its size along X and Z, and its middle
 *   where that lies off the Y axis.
 * @param color Its flat colour.
 * @returns The declared part.
 */
export function sectionBar<D extends string>(
  id: string,
  sections: readonly Readonly<{
    y: Bind<D>;
    width: Bind<D>;
    depth: Bind<D>;
    x?: Bind<D>;
    z?: Bind<D>;
  }>[],
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  const side = (
    middle: Bind<D> | undefined,
    size: Bind<D>,
    sign: 1 | -1,
  ): Bind<D> => {
    const half: Bind<D> = scaled(scaled<never>(0.5, sign), size);
    return middle === undefined ? half : sum(middle, half);
  };
  return {
    id,
    shape: {
      type: "loft",
      outer: sections.map(({ y, width, depth, x, z }) =>
        (
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ] as const
        ).map(([right, front]) => ({
          x: side(x, width, right),
          y,
          z: side(z, depth, front),
        })),
      ),
    },
    color,
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
