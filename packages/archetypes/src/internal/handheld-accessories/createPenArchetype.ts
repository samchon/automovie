import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** A cylindrical pen lying along `+Z`, its writing tip at the far end. */
export function createPenArchetype(
  params: AutoMovieArchetypePen.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePen.Affordance,
  StationeryDrawDimension
> {
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const { location, id, ...fixed } = params;
  const draw = drawStationery("pen", fixed, seed);
  const radius = { operator: "*", left: 0.5, right: thickness } as const;
  const tip = { part: "barrel", align: { y: "max" }, axes: "model" } as const;
  return {
    type: "model", location, id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.pen,
    draw,
    parts: [
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { z: length } },
        },
        color: "#2a4d8f",
      },
    ],
    stands: true,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...tip,
          offset: { z: -0.03 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { ...tip, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
