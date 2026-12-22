import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * Corners of a pin-tumbler blade as shares of its length and width: a straight
 * back, a pointed tip and five cuts of unequal depth.
 */
const CORNERS = [
  { along: 0, across: -0.5 },
  { along: 0.92, across: -0.5 },
  { along: 1, across: -0.1 },
  { along: 0.9, across: 0.2 },
  { along: 0.82, across: -0.05 },
  { along: 0.74, across: 0.3 },
  { along: 0.66, across: 0.05 },
  { along: 0.58, across: 0.35 },
  { along: 0.5, across: -0.1 },
  { along: 0.42, across: 0.3 },
  { along: 0.34, across: 0.1 },
  { along: 0.26, across: 0.5 },
  { along: 0, across: 0.5 },
] as const;

/**
 * A key's blade as one ring of an extrusion, from the origin to its tip along
 * `+X`.
 *
 * @param length Its length.
 * @param width Its width at the shoulder, along Y.
 * @returns Its corners, counterclockwise from the shoulder's lower one.
 */
export function keyBladeOutline<D extends string>(
  length: Bind<D>,
  width: Bind<D>,
): readonly IAutoMovieModelDeclaration.IBind<
  Pick<IAutoMovieVector3, "x" | "y">,
  D
>[] {
  return CORNERS.map(({ along, across }) => ({
    x: scaled(along, length),
    y: scaled(across, width),
  }));
}
