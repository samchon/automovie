import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCigarette } from "../../models/props/equipment/AutoMovieArchetypeCigarette";
import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { touching } from "../contact-surfaces/touching";
import { CIGARETTE_COLORS } from "./CIGARETTE_COLORS";
import { drawSmoking } from "./drawSmoking";

/** A cigarette lying along `+Z`, from its filter's end to its lit end. */
export function createCigaretteArchetype(
  params: AutoMovieArchetypeCigarette.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCigarette.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  const colors = { ...CIGARETTE_COLORS, ...params.colors };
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
        color: colors.filter,
      },
      {
        id: "paper",
        shape: {
          type: "strut",
          radius,
          from: { part: "filter", align: { y: "max" } },
          to: { part: null, offset: { z: { dimension: "length" } } },
        },
        color: colors.paper,
      },
    ],
    stands: true,
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "paper",
          align: { y: { share: { dimension: "pinch" } } },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: { dimension: "diameter" },
      },
      {
        id: "mouth",
        at: {
          part: "filter",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "flame",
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
