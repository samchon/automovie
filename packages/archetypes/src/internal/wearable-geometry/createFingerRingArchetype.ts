import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFingerRing } from "../../props/equipment/AutoMovieArchetypeFingerRing";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { FINGER_RING_BANDS } from "./FINGER_RING_BANDS";
import { FINGER_RING_PIECES } from "./FINGER_RING_PIECES";
import { FINGER_RING_UNITS } from "./FINGER_RING_UNITS";

/** A plain ring of round wire in the XY plane, the finger along Z. */
export function createFingerRingArchetype(
  params: AutoMovieArchetypeFingerRing.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFingerRing.Affordance,
  AutoMovieArchetypeFingerRing.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeFingerRing.Dimension>({
      family: "fingerRing",
      units: FINGER_RING_UNITS,
      seed,
      fixed: params,
      bands: FINGER_RING_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { circumference, wire, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeFingerRing.Dimension, number>
  >;
  // The wire's centreline lies half a wire outside the inner circumference.
  const radius: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1 / (2 * Math.PI), powers: { circumference: 1 } },
        { factor: 0.5, powers: { wire: 1 } },
      ],
    },
    { circumference, wire },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "finger ring",
    dimensions: dimensions.value,
    parts: [
      {
        id: "band",
        shape: {
          type: "torus",
          radius,
          tube: sumArchetypeTerms([0.5, wire]),
          segments: FINGER_RING_PIECES,
        },
        color: "#d4af37",
      },
    ],
    connections: [
      { parent: { part: null, turn: { x: 90 } }, child: { part: "band" } },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
        depth: wire,
      },
      {
        id: "hold",
        kind: "handle",
        at: {
          part: null,
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: wire,
      },
    ],
    physics: { mass, material: "steel" },
  });
}
