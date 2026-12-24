import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * How one hand holds a phone or a remote: a power grip on the back and a lateral
 * pinch across its width near the bottom.
 */
export function declareDeviceGrips(
  hold: AutoMovieArchetypeDevice.IHold,
): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<"grip" | "pinch">,
  Dimension
>[] {
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  return [
    {
      id: "grip",
      kind: "handle",
      symmetry: "none",
      at: {
        part: null,
        offset: { y: scaled(hold.y, height) },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: thickness,
      length: scaled(hold.length, height),
    },
    {
      id: "pinch",
      kind: "handle",
      symmetry: "none",
      at: {
        part: null,
        offset: { y: hold.pinch },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "lateral",
      aperture: thickness,
      length: quantity<Dimension>("width"),
    },
  ];
}

type Dimension = AutoMovieArchetypeDevice.Dimension;
