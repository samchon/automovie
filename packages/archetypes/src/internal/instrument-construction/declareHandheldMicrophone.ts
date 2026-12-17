import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../music/AutoMovieArchetypeMicrophone";

/**
 * A handheld vocal microphone lying along `+X`, its handle from the tail at the
 * origin to the grille, whose far end is the mouth's side.
 */
export function declareHandheldMicrophone(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeMicrophone.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const { length, head, tail, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeMicrophone.Dimension, number>
  >;
  const neck: number = length - head;
  return {
    id,
    name: "microphone",
    dimensions,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: tail / 2,
          from: { part: null, offset: { y: head / 2 } },
          to: { part: "grille", align: { x: "min" } },
        },
        color: "#3a3d42",
      },
      {
        id: "grille",
        shape: { type: "sphere", radius: head / 2 },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: neck, y: head / 2 } },
        child: { part: "grille", align: { x: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        grip: "power",
        aperture: tail,
        length: neck,
      },
      {
        id: "head",
        kind: "socket",
        direction: "along",
        at: {
          part: "grille",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: "z" },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
