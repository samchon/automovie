import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpectacles } from "../../props/equipment/AutoMovieArchetypeSpectacles";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IWornPropDrawParams } from "./IWornPropDrawParams";
import { WORN_PROP_DRAW_THIN } from "./WORN_PROP_DRAW_THIN";
import { drawWearable } from "./drawWearable";

/**
 * Spectacles standing on their lenses' lower edge, the front at Z zero and a
 * temple back from each end of it.
 */
export function createSpectaclesArchetype(
  params: Omit<IWornPropDrawParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSpectacles.Affordance,
  AutoMovieArchetypeSpectacles.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawWearable("spectacles", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, height, depth, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSpectacles.Dimension, number>
  >;
  // Each temple's outer side is flush with the end of the front.
  const temple: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { width: 1 } },
        { factor: -WORN_PROP_DRAW_THIN / 2 },
      ],
    },
    { width },
  );
  const rise = (share: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: share, powers: { height: 1 } }] },
      { height },
    );
  const rear: number = sumArchetypeTerms([-1, depth]);
  const temples = [
    { id: "leftTemple", x: temple },
    { id: "rightTemple", x: sumArchetypeTerms([-1, temple]) },
  ] as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "spectacles",
    dimensions: dimensions.value,
    parts: [
      {
        id: "front",
        shape: { type: "box", width, height, depth: WORN_PROP_DRAW_THIN },
        color: "#1d1f22",
      },
      ...temples.map(
        ({ id, x }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius: WORN_PROP_DRAW_THIN / 2,
              from: {
                part: "front",
                align: { y: "min", z: "min" },
                offset: { x, y: rise(0.7) },
              },
              to: { part: null, offset: { x, y: rise(0.7), z: rear } },
            },
            color: "#1d1f22",
          }) as const,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "front", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: { part: "front", facing: { out: { x: 0, y: 0, z: 1 } } },
        grip: "precision",
        aperture: WORN_PROP_DRAW_THIN,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "front",
          align: { y: "min", z: "min" },
          offset: { y: rise(0.4) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
