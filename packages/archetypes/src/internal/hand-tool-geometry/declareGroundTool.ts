import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * The round shaft of a tool that stands on its working end, held in two hands
 * over its whole length, and the working face on the ground.
 *
 * @param face The middle of the working face, on the part that carries it.
 * @param foot Where the shaft starts, above the ground.
 * @param end Where it ends, below any crossbar.
 * @param density The density of its material beside the other parts.
 * @param color Its color.
 * @returns The shaft, the face and the hold along the shaft, which its tool names.
 */
export function declareGroundTool(
  face: Pick<IAutoMovieModelAnchor, "part" | "align">,
  foot: Bind,
  end: Bind,
  density: number,
  color: string,
): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, LongImplementDrawDimension>;
  face: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"face">, LongImplementDrawDimension>;
  hold: {
    readonly symmetry: "round";
    readonly at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, LongImplementDrawDimension>;
    readonly aperture: Bind;
    readonly length: Bind;
  };
} {
  const shaftDiameter = quantity<LongImplementDrawDimension>("shaftDiameter");
  return {
    part: {
      id: "shaft",
      shape: {
        type: "strut",
        radius: scaled(0.5, shaftDiameter),
        from: { part: null, offset: { y: foot } },
        to: { part: null, offset: { y: end } },
      },
      color,
      density,
    },
    face: {
      id: "face",
      at: {
        ...face,
        facing: { out: { x: 0, y: -1, z: 0 } },
        axes: "model",
      },
      width: quantity("width"),
    },
    hold: {
      symmetry: "round",
      at: {
        part: "shaft",
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
      },
      aperture: shaftDiameter,
      length: difference(end, foot),
    },
  };
}

type Bind = IAutoMovieModelDeclaration.IBind<number, LongImplementDrawDimension>;
