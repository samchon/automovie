import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { SWIM_FIN_UNITS } from "./SWIM_FIN_UNITS";

type Dimension = AutoMovieArchetypeSwimFin.Dimension;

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

/** One rubber swimming fin: a full foot pocket with the blade ahead of the toes. */
export function createSwimFinArchetype(
  params: AutoMovieArchetypeSwimFin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwimFin.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "swimFin",
    name: "swim fin",
    draw: {
      family: "swimFin",
      units: SWIM_FIN_UNITS,
      seed,
      fixed: params,
      limits: {
        length: limit("m", "Supply swim fin blade length in metres."),
        width: limit("m", "Supply swim fin blade width in metres."),
        mass: limit("kg", "Supply single swim fin mass in kilograms."),
      },
    },
    parts: [
      {
        id: "pocket",
        shape: { type: "box", width: 0.11, height: 0.08, depth: 0.28 },
        color: "#1f2a36",
      },
      {
        id: "blade",
        shape: { type: "box", width, height: 0.006, depth: length },
        color: "#2b7fd0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: 0.12 } },
        child: { part: "pocket", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: 0.01, z: 0.26 } },
        child: { part: "blade", align: { z: "min" } },
      },
    ],
    sites: [
      {
        id: "blade",
        kind: "surface",
        at: { part: "blade", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: 0.07, z: 0.04 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "rubber" },
  };
}
