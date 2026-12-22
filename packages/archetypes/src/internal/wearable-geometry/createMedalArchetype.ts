import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { MEDAL_BANDS } from "./MEDAL_BANDS";
import { MEDAL_UNITS } from "./MEDAL_UNITS";

type Dimension = AutoMovieArchetypeMedal.Dimension;

/** A round medal hanging from a ribbon whose top is the origin. */
export function createMedalArchetype(
  params: AutoMovieArchetypeMedal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMedal.Affordance, Dimension> {
  const half: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: 0.5,
    right: { dimension: "diameter" },
  };
  const negHalf: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: -0.5,
    right: { dimension: "diameter" },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "medal",
    name: "medal",
    draw: {
      family: "medal",
      units: MEDAL_UNITS,
      seed,
      fixed: params,
      bands: MEDAL_BANDS,
    },
    parts: [
      {
        id: "ribbon",
        shape: {
          type: "box",
          width: 0.035,
          height: { dimension: "ribbon" },
          depth: 0.002,
        },
        color: "#1f4fa3",
      },
      {
        id: "disc",
        shape: {
          type: "strut",
          radius: half,
          from: {
            part: "ribbon",
            align: { y: "min" },
            offset: { y: negHalf, z: -0.004 },
          },
          to: {
            part: "ribbon",
            align: { y: "min" },
            offset: { y: negHalf, z: 0.004 },
          },
        },
        color: "#c9a227",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "ribbon", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "ribbon",
          align: { y: "min" },
          offset: { y: 0.02 },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "lateral",
        aperture: 0.002,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "disc",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
