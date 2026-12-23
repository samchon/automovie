import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_WALL } from "./VESSEL_WALL";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

/** A foot half as wide as a bowl's rim, authored; an ashtray's wall is upright. */
const FOOT = { bowl: 0.5, ashtray: 1 } as const;

/**
 * A ceramic bowl held from beneath in two hands, or a glass ashtray pinched from
 * below.
 */
export function createDishArchetype(
  kind: "bowl" | "ashtray",
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  "rim" | "inside" | "body",
  AutoMovieArchetypeVessel.Dimension
> {
  const well = declareVesselWell(VESSEL_COLORS[kind], FOOT[kind]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: drawVessel(kind, params, seed),
    parts: well.parts,
    connections: well.connections,
    sites: [
      ...well.sites,
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "floor",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: kind === "bowl" ? "two-hand" : "precision",
        aperture: VESSEL_WALL,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: kind === "bowl" ? "ceramic" : "glass",
    },
  };
}
