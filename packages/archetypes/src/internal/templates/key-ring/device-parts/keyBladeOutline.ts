import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { KEY_BLADE_CORNERS } from "./KEY_BLADE_CORNERS";

/**
 * A key's blade as one ring of an extrusion, from the origin to its tip along
 * `+X`.
 *
 * @param length Its length.
 * @param width Its width at the shoulder, along Y.
 * @param corners Its corners as shares of both, counterclockwise.
 * @returns Its corners, counterclockwise from the shoulder's lower one.
 */
export function keyBladeOutline<D extends string>(
  length: Bind<D>,
  width: Bind<D>,
  corners: readonly {
    readonly along: number;
    readonly across: number;
  }[] = KEY_BLADE_CORNERS,
): readonly IAutoMovieModelDeclaration.IBind<
  Pick<IAutoMovieVector3, "x" | "y">,
  D
>[] {
  return corners.map(({ along, across }) => ({
    x: scaled(along, length),
    y: scaled(across, width),
  }));
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
