import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCigarette } from "../../props/equipment/AutoMovieArchetypeCigarette";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { ISmokingPropDrawParams } from "./ISmokingPropDrawParams";
import { drawSmoking } from "./drawSmoking";

/** A cigarette lying along `+Z`, from its filter's end to its lit end. */
export function createCigaretteArchetype(
  params: Pick<
    ISmokingPropDrawParams,
    "id" | "length" | "diameter" | "filter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCigarette.Affordance,
  AutoMovieArchetypeCigarette.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawSmoking("cigarette", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, diameter, filter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeCigarette.Dimension, number>>;
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "cigarette",
    dimensions: dimensions.value,
    parts: [
      {
        id: "filter",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { z: filter } },
        },
        color: "#c98f4e",
      },
      {
        id: "paper",
        shape: {
          type: "strut",
          radius,
          from: { part: "filter", align: { y: "max" } },
          to: { part: null, offset: { z: length } },
        },
        color: "#f1efe8",
      },
    ],
    stands: true,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "paper",
          align: { y: "min" },
          axes: "model",
          offset: { z: 0.01 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: diameter,
      },
      {
        id: "mouth",
        kind: "socket",
        direction: "along",
        at: {
          part: "filter",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "flame",
        kind: "socket",
        direction: "along",
        at: {
          part: "paper",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
