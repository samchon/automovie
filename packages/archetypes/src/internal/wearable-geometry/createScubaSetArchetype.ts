import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { SCUBA_SET_UNITS } from "./SCUBA_SET_UNITS";

type Dimension = AutoMovieArchetypeScubaSet.Dimension;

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

/** A scuba cylinder on a buoyancy jacket, with its first-stage regulator. */
export function createScubaSetArchetype(
  params: AutoMovieArchetypeScubaSet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScubaSet.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scubaSet",
    name: "a scuba set",
    draw: {
      family: "scubaSet",
      units: SCUBA_SET_UNITS,
      seed,
      fixed: params,
      limits: {
        length: limit("m", "Supply scuba cylinder length in metres."),
        diameter: limit("m", "Supply scuba cylinder diameter in metres."),
        mass: limit("kg", "Supply scuba set mass in kilograms."),
      },
    },
    parts: [
      {
        id: "cylinder",
        shape: {
          type: "cylinder",
          radius: {
            operator: "*",
            left: 0.5,
            right: { dimension: "diameter" },
          },
          height: length,
        },
        color: "#c8cdd1",
      },
      {
        id: "jacket",
        shape: { type: "box", width: 0.36, height: 0.5, depth: 0.06 },
        color: "#1f2a36",
      },
      {
        id: "first-stage",
        shape: { type: "sphere", radius: 0.035 },
        color: "#6b7177",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "jacket", align: { z: "max" } },
      },
      {
        parent: { part: "jacket", align: { z: "max" }, offset: { z: 0.02 } },
        child: { part: "cylinder", align: { z: "min" } },
      },
      {
        parent: { part: "cylinder", align: { y: "max" }, offset: { y: 0.03 } },
        child: { part: "first-stage" },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "jacket",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "regulator",
        kind: "socket",
        at: {
          part: null,
          offset: {
            x: 0.1,
            // The mouth takes the second stage 0.05 above the cylinder's middle.
            y: {
              operator: "+",
              left: { operator: "*", left: 0.5, right: length },
              right: 0.05,
            },
            z: -0.15,
          },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
