import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePen } from "../../props/equipment/AutoMovieArchetypePen";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IStationeryDrawParams } from "./IStationeryDrawParams";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** A cylindrical pen lying along `+Z`, its writing tip at the far end. */
export function createPenArchetype(
  params: Pick<
    IStationeryDrawParams,
    "id" | "length" | "thickness" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePen.Affordance,
  AutoMovieArchetypePen.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStationery("pen", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, thickness, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypePen.Dimension, number>
  >;
  const radius: number = sumArchetypeTerms([0.5, thickness]);
  const tip = { part: "barrel", align: { y: "max" }, axes: "model" } as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: STATIONERY_DRAW_NAMES.pen,
    dimensions: dimensions.value,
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
  });
}
