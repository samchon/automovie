import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { difference } from "./difference";
import { scaled } from "./scaled";
import { sum } from "./sum";

/**
 * A rectangle with cut corners as one loft section.
 *
 * @param plane The section's plane: `xz` lies level, `xy` stands upright.
 * @param at The section's place along the axis square to its plane.
 * @param halfWidth Half of its size along X.
 * @param halfHeight Half of its size along the plane's other axis.
 * @param chamfer Length cut from each corner, at most both halves.
 * @param centre Its middle along X and the other axis; on both axes if absent.
 * @returns Its eight corners in order round it.
 */
export function chamferedSection<D extends string>(
  plane: "xz" | "xy",
  at: Bind<D>,
  halfWidth: Bind<D>,
  halfHeight: Bind<D>,
  chamfer: Bind<D>,
  centre?: Readonly<{ x: Bind<D>; other: Bind<D> }>,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[] {
  const place = (
    from: Bind<D> | undefined,
    side: 1 | -1,
    size: Bind<D>,
  ): Bind<D> => {
    const shift: Bind<D> = side === 1 ? size : scaled(-1, size);
    return from === undefined ? shift : sum(from, shift);
  };
  const innerWidth = difference(halfWidth, chamfer);
  const innerHeight = difference(halfHeight, chamfer);
  const corner = (
    right: 1 | -1,
    width: Bind<D>,
    up: 1 | -1,
    height: Bind<D>,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D> => {
    const x: Bind<D> = place(centre?.x, right, width);
    const other: Bind<D> = place(centre?.other, up, height);
    return plane === "xz" ? { x, y: at, z: other } : { x, y: other, z: at };
  };
  return [
    corner(-1, innerWidth, -1, halfHeight),
    corner(1, innerWidth, -1, halfHeight),
    corner(1, halfWidth, -1, innerHeight),
    corner(1, halfWidth, 1, innerHeight),
    corner(1, innerWidth, 1, halfHeight),
    corner(-1, innerWidth, 1, halfHeight),
    corner(-1, halfWidth, 1, innerHeight),
    corner(-1, halfWidth, -1, innerHeight),
  ];
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
