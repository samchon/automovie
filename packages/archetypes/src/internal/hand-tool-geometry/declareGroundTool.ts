import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { LongImplementDrawDimension as Dimension } from "./LongImplementDrawDimension";

/**
 * The round shaft of a tool that stands on its working end, held in two hands
 * over its whole length, and the working face on the ground.
 *
 * @param face The middle of the working face, on the part that carries it.
 * @param foot Where the shaft starts, above the ground.
 * @param end Where it ends, below any crossbar.
 * @param density The density of its material beside the other parts.
 */
export function declareGroundTool(
  face: Pick<IAutoMovieModelAnchor, "part" | "align">,
  foot: Bind,
  end: Bind,
  density: number,
): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  sites: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"face" | "shaft">, Dimension>[];
} {
  const shaftDiameter = quantity<Dimension>("shaftDiameter");
  return {
    part: {
      id: "shaft",
      shape: {
        type: "strut",
        radius: scaled(0.5, shaftDiameter),
        from: { part: null, offset: { y: foot } },
        to: { part: null, offset: { y: end } },
      },
      color: "#b98d5b",
      density,
    },
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          ...face,
          facing: { out: { x: 0, y: -1, z: 0 } },
          axes: "model",
        },
        width: quantity("width"),
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: shaftDiameter,
        length: difference(end, foot),
      },
    ],
  };
}

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
