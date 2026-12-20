import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeStagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { PRIMING_WIRE } from "./PRIMING_WIRE";

/** An open ring with the stem seated at its crown. */
export function declareStagePrimingWire(
  params: AutoMovieArchetypeStagePrimingWire.IParams,
  draw: IAutoMovieModelDraw<HandToolDrawDimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeStagePrimingWire.Affordance, HandToolDrawDimension> {
  const { wire, ring } = PRIMING_WIRE;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const stem = { operator: "-", left: length, right: ring } as const;
  return {
    id: params.id ?? "tool",
    location: params.location,
    type: "model",
    name: "primingWire",
    draw,
    parts: [
      {
        id: "ring",
        color: "#4a4d52",
        surface: "steel",
        shape: {
          type: "torus", radius: (ring - wire) / 2, tube: wire / 2,
          sides: 12, segments: 32,
        },
      },
      {
        id: "stem",
        color: "#4a4d52",
        surface: "steel",
        shape: { type: "cylinder", radius: wire / 2, height: stem },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: ring / 2 }, turn: { z: -90 } },
        child: { part: "ring" },
      },
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "stem", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "ring",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: wire,
        length: ring,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "stem", align: { y: "max" } },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
