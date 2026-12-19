import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { SNORKEL_BANDS } from "./SNORKEL_BANDS";
import { SNORKEL_UNITS } from "./SNORKEL_UNITS";

/** The tube's radius, metres. */
const RADIUS: number = 0.011;

/** The barrel's foot beside the head, seen from the mouth. */
const FOOT = { part: null, offset: { x: 0.04, z: -0.03 } } as const;

/** A snorkel with a mouthpiece and a vertical tube beside the head. */
export function createSnorkelArchetype(
  params: AutoMovieArchetypeSnorkel.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSnorkel.Affordance,
  AutoMovieArchetypeSnorkel.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeSnorkel.Dimension>({
      family: "snorkel",
      units: SNORKEL_UNITS,
      seed,
      fixed: params,
      bands: SNORKEL_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { length, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSnorkel.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "a snorkel",
    dimensions: dimensions.value,
    parts: [
      {
        id: "barrel",
        shape: { type: "cylinder", radius: RADIUS, height: length },
        color: "#f2c230",
      },
      {
        id: "mouthpiece",
        shape: {
          type: "strut",
          radius: RADIUS,
          from: { part: null },
          to: FOOT,
        },
        color: "#1f2a36",
      },
    ],
    connections: [
      { parent: FOOT, child: { part: "barrel", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "top",
        kind: "socket",
        at: { part: "barrel", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "rubber" },
  });
}
