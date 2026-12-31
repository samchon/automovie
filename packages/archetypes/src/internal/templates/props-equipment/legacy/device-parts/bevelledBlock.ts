import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";

import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/**
 * A solid block centred on its origin with every edge and corner cut by one
 * bevel, as a moulded or machined housing has.
 *
 * @param id The part's id.
 * @param size Its sizes along X, Y and Z.
 * @param bevel Length cut from each edge, less than a quarter of the least size.
 * @param color Its flat colour.
 * @returns The declared part.
 */
export function bevelledBlock<D extends string>(
  id: string,
  size: Readonly<Record<"x" | "y" | "z", Bind<D>>>,
  bevel: Bind<D>,
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement & { shape: IAutoMovieModelShapeLoft }, D> {
  const x = scaled(0.5, size.x);
  const y = scaled(0.5, size.y);
  const z = scaled(0.5, size.z);
  const low = scaled(-1, y);
  const inner = (half: Bind<D>): Bind<D> => difference(half, bevel);
  return {
    id,
    shape: {
      type: "loft",
      outer: [
        chamferedSection("xz", low, inner(x), inner(z), bevel),
        chamferedSection("xz", scaled(-1, inner(y)), x, z, bevel),
        chamferedSection("xz", inner(y), x, z, bevel),
        chamferedSection("xz", y, inner(x), inner(z), bevel),
      ],
    },
    color,
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
