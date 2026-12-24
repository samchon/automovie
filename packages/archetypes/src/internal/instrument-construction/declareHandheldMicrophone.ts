import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { touching } from "../contact-surfaces/touching";

/**
 * A handheld vocal microphone lying along `+X`, its handle from the tail at the
 * origin to the grille, whose far end is the mouth's side.
 */
export function declareHandheldMicrophone(
  params: AutoMovieArchetypeMicrophone.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const mass = { dimension: "mass" } as const;
  const tail = { dimension: "tail" } as const;
  const head = { dimension: "head" } as const;
  const neck = {
    operator: "-",
    left: { dimension: "length" },
    right: head,
  } as const;
  const axis = { operator: "/", left: head, right: 2 } as const;
  const handle = { operator: "/", left: tail, right: 2 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "microphone",
    name: "microphone",
    draw,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: handle,
          from: { part: null, offset: { y: axis } },
          to: { part: "grille", align: { x: "min" } },
        },
        color: "#3a3d42",
      },
      {
        id: "grille",
        shape: { type: "sphere", radius: axis },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: neck, y: axis } },
        child: { part: "grille", align: { x: "min" } },
      },
    ],
    sites: touching([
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
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
