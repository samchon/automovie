import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCigarette } from "../../models/props/equipment/AutoMovieArchetypeCigarette";
import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { touching } from "../contact-surfaces/touching";
import { drawSmoking } from "./drawSmoking";

/** A cigarette lying along `+Z`, from its filter's end to its lit end. */
export function createCigaretteArchetype(
  params: AutoMovieArchetypeCigarette.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCigarette.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  const radius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "diameter" },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cigarette",
    name: "cigarette",
    draw: drawSmoking("cigarette", { pinch: PINCH, ...params }, seed),
    parts: [
      {
        id: "filter",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { z: { dimension: "filter" } } },
        },
        color: "#c98f4e",
      },
      {
        id: "paper",
        shape: {
          type: "strut",
          radius,
          from: { part: "filter", align: { y: "max" } },
          to: { part: null, offset: { z: { dimension: "length" } } },
        },
        color: "#f1efe8",
      },
    ],
    stands: true,
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "paper",
          align: { y: { share: { dimension: "pinch" } } },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: { dimension: "diameter" },
      },
      {
        id: "mouth",
        kind: "socket",
        direction: "along",
        at: {
          part: "filter",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "flame",
        kind: "socket",
        direction: "along",
        at: {
          part: "paper",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}

/** Where the fingers hold it unless the author says: just past the filter. */
const PINCH: number = 0.17;
