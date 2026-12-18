import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLongCane } from "../../props/equipment/AutoMovieArchetypeLongCane";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { LONG_CANE_BANDS } from "./LONG_CANE_BANDS";
import { LONG_CANE_GRIP } from "./LONG_CANE_GRIP";
import { LONG_CANE_UNITS } from "./LONG_CANE_UNITS";

/** The red foot's length, metres. */
const FOOT: number = 0.25;

/**
 * A long white cane: a straight rigid shaft swept ahead of a blind traveller's
 * feet, held at its grip at the top and touching the floor at its tip.
 */
export function createLongCaneArchetype(
  params: AutoMovieArchetypeLongCane.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLongCane.Affordance,
  AutoMovieArchetypeLongCane.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeLongCane.Dimension>({
      family: "longCane",
      units: LONG_CANE_UNITS,
      seed,
      fixed: params,
      bands: LONG_CANE_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { length, diameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeLongCane.Dimension, number>
  >;
  const handle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1.4, powers: { diameter: 1 } }] },
    { diameter },
  );
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "long cane",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: FOOT } },
        },
        color: "#c0262d",
      },
      {
        id: "white",
        shape: {
          type: "strut",
          radius,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: "handle", align: { y: "min" } },
        },
        color: "#f2f2f2",
      },
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, handle]),
          height: LONG_CANE_GRIP,
        },
        color: "#202020",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "handle", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        grip: "power",
        aperture: handle,
        length: LONG_CANE_GRIP,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
