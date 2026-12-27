import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/**
 * The hollow bowl of a spoon or a ladle beyond its handle's end, the lower half
 * of an ellipsoid that opens toward `+Z` at the handle's middle.
 *
 * @param color Its color.
 */
export function declareCutleryBowl(color: string): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, HandToolDrawDimension>;
  connection: IAutoMovieModelConnection;
  site: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"face">, HandToolDrawDimension>;
} {
  return {
    part: {
      id: "bowl",
      shape: {
        type: "dome",
        radii: {
          x: scaled(0.5, quantity("bowlWidth")),
          y: quantity("bowlDepth"),
          z: scaled(0.5, quantity("bowl")),
        },
        wall: quantity("sheet"),
        latitude: { from: -90, to: 0 },
        // Corners on both axes, where the rim is measured and the handle ends.
        longitudes: 24,
      },
      color,
      roughness: SURFACE_ROUGHNESS.polishedSteel,
      surface: "steel",
    },
    connection: {
      parent: {
        part: "handle",
        align: { y: "max" },
        turn: { x: 90 },
        axes: "model",
      },
      child: { part: "bowl", align: { y: "max", z: "max" } },
    },
    site: {
      id: "face",
      at: {
        part: "bowl",
        align: { y: "max" },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
    },
  };
}
