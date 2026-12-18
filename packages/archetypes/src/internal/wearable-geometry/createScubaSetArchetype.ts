import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeScubaSet } from "../../props/equipment/AutoMovieArchetypeScubaSet";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { SCUBA_SET_BANDS } from "./SCUBA_SET_BANDS";
import { SCUBA_SET_UNITS } from "./SCUBA_SET_UNITS";

/** A scuba cylinder on a buoyancy jacket, with its first-stage regulator. */
export function createScubaSetArchetype(
  params: AutoMovieArchetypeScubaSet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeScubaSet.Affordance,
  AutoMovieArchetypeScubaSet.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeScubaSet.Dimension>({
      family: "scubaSet",
      units: SCUBA_SET_UNITS,
      seed,
      fixed: params,
      bands: SCUBA_SET_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { length, diameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeScubaSet.Dimension, number>
  >;
  // The mouth takes the second stage 0.05 above the cylinder's middle.
  const mouth: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { length: 1 } }, { factor: 0.05 }] },
    { length },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "a scuba set",
    dimensions: dimensions.value,
    parts: [
      {
        id: "cylinder",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, diameter]),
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
        at: { part: null, offset: { x: 0.1, y: mouth, z: -0.15 } },
      },
    ],
    physics: { mass, material: "steel" },
  });
}
