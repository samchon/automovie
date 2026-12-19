import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { SURFBOARD_BANDS } from "./SURFBOARD_BANDS";
import { SURFBOARD_MODELS } from "./SURFBOARD_MODELS";
import { SURFBOARD_UNITS } from "./SURFBOARD_UNITS";

/**
 * A shortboard lying flat on the ground, its length along `Z` and its nose
 * toward `-Z`.
 */
export function createSurfboardArchetype(
  params: AutoMovieArchetypeSurfboard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSurfboard.Affordance,
  AutoMovieArchetypeSurfboard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSurfboard.Dimension,
    { model: AutoMovieArchetypeSurfboard.Model }
  >({
    family: "surfboard",
    units: SURFBOARD_UNITS,
    seed,
    fixed: params,
    bands: SURFBOARD_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          "5'10": { figures: SURFBOARD_MODELS["5'10"] },
          "6'0": { figures: SURFBOARD_MODELS["6'0"] },
          "6'2": { figures: SURFBOARD_MODELS["6'2"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { width, thickness, length, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeSurfboard.Dimension, number>>;
  const share = (
    dimension: AutoMovieArchetypeSurfboard.Dimension,
    factor: number,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { [dimension]: 1 } }] },
      dimensions.value.values,
    );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: `surfboard ${dimensions.value.choices.model}`,
    dimensions: dimensions.value,
    parts: [
      {
        id: "board",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#f4f1e8",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "board", align: { y: "min" } } },
    ],
    sites: [
      ...(
        [
          { id: "deck", offset: {}, width, depth: length },
          {
            id: "prone",
            offset: { z: share("length", 1 / 12) },
            width,
            depth: share("length", 1 / 3),
          },
          // The palms press inside the rails, ahead of the prone hips.
          {
            id: "leftPalm",
            offset: {
              x: share("width", -1 / 3),
              z: share("length", -1 / 6),
            },
            width: share("width", 1 / 3),
            depth: share("length", 1 / 6),
          },
          {
            id: "rightPalm",
            offset: {
              x: share("width", 1 / 3),
              z: share("length", -1 / 6),
            },
            width: share("width", 1 / 3),
            depth: share("length", 1 / 6),
          },
          {
            id: "frontStance",
            offset: { z: share("length", -1 / 5) },
            width,
            depth: share("length", 1 / 5),
          },
          {
            id: "rearStance",
            offset: { z: share("length", 1 / 5) },
            width,
            depth: share("length", 1 / 5),
          },
        ] as const
      ).map(
        ({ offset, ...patch }) =>
          ({
            ...patch,
            kind: "surface",
            at: { part: "board", align: { y: "max" }, offset },
          }) as const,
      ),
      {
        id: "rail",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "board",
          align: { x: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: thickness,
      },
      {
        id: "leftRail",
        kind: "ledge",
        at: {
          part: "board",
          align: { x: "max", y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length,
      },
      {
        id: "rightRail",
        kind: "ledge",
        at: {
          part: "board",
          align: { x: "min", y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
