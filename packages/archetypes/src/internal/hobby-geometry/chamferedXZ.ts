import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** A rectangle's corner cut as a share of its width. */
const CUT: number = 0.14;

/**
 * A rectangle in X and Z at one height Y, centred on the vertical axis, with
 * its corners cut by a share of the width. The depth must exceed 0.28 widths.
 *
 * @param width Size along X.
 * @param depth Size along Z.
 * @param y Height of the section.
 * @returns The eight corners in order round the section.
 */
export function chamferedXZ<D extends string>(
  width: Bind<D>,
  depth: Bind<D>,
  y: Bind<D>,
): readonly Readonly<{ x: Bind<D>; y: Bind<D>; z: Bind<D> }>[] {
  const halfWidth = scaled(0.5, width);
  const halfDepth = scaled(0.5, depth);
  const chamfer = scaled(CUT, width);
  const across = difference(halfWidth, chamfer);
  const along = difference(halfDepth, chamfer);
  return [
    { x: scaled(-1, halfWidth), y, z: scaled(-1, along) },
    { x: scaled(-1, across), y, z: scaled(-1, halfDepth) },
    { x: across, y, z: scaled(-1, halfDepth) },
    { x: halfWidth, y, z: scaled(-1, along) },
    { x: halfWidth, y, z: along },
    { x: across, y, z: halfDepth },
    { x: scaled(-1, across), y, z: halfDepth },
    { x: scaled(-1, halfWidth), y, z: along },
  ];
}
