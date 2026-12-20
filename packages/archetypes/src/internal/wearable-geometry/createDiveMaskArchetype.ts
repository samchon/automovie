import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { DIVE_MASK_UNITS } from "./DIVE_MASK_UNITS";

type Dimension = AutoMovieArchetypeDiveMask.Dimension;

function limit(
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> {
  return {
    minimum: 0,
    maximum: null,
    open: "minimum",
    required: true,
    unit,
    source,
  };
}

/** A diving mask over the eyes and nose, its lens on the origin. */
export function createDiveMaskArchetype(
  params: AutoMovieArchetypeDiveMask.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiveMask.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "diveMask",
    name: "a diving mask",
    draw: {
      family: "diveMask",
      units: DIVE_MASK_UNITS,
      seed,
      fixed: params,
      limits: {
        width: limit("m", "Supply dive mask lens width in metres."),
        height: limit("m", "Supply dive mask lens height in metres."),
        mass: limit("kg", "Supply dive mask mass in kilograms."),
      },
    },
    parts: [
      {
        id: "lens",
        shape: {
          type: "box",
          width,
          height: { dimension: "height" },
          depth: 0.03,
        },
        color: "#9fd3e8",
      },
      {
        id: "strap",
        shape: {
          type: "box",
          // The strap reaches 0.02 past the lens on each side.
          width: { operator: "+", left: width, right: 0.04 },
          height: 0.02,
          depth: 0.01,
        },
        color: "#1f2a36",
      },
    ],
    connections: [
      {
        parent: { part: "lens", offset: { z: -0.06 } },
        child: { part: "strap" },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "lens",
          offset: { z: -0.02 },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "nose",
        kind: "socket",
        at: { part: "lens", align: { y: "min" }, offset: { z: 0.01 } },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "rubber" },
  };
}
