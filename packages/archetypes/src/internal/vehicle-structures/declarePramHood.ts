import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { AXLE } from "./AXLE";
import { declareFoldingHood } from "./declareFoldingHood";

/**
 * A folding hood over the front end of the bed, which turns about a line across
 * the tops of the side walls.
 *
 * @param hood The hood's figures; none when absent.
 * @param across The bassinet's outside width.
 * @param color The hood's colour.
 */
export function declarePramHood(
  hood: AutoMovieArchetypePram.IHood | undefined,
  across: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  color: string,
): ReturnType<typeof declareFoldingHood<Dimension>> {
  return declareFoldingHood<Dimension>(
    hood,
    {
      // From the inside of the left wall to the bed's middle.
      part: "leftWall",
      align: { x: "min", y: "max", z: "max" },
      offset: {
        x: difference(quantity<Dimension>("wall"), scaled(0.5, across)),
        z: -(hood?.radius ?? 0),
      },
      ...AXLE,
    },
    across,
    color,
  );
}

type Dimension = AutoMovieArchetypePram.Dimension;
