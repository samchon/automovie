import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSqueezeTube } from "../../props/container/AutoMovieArchetypeSqueezeTube";
import type { AutoMovieArchetypeCareItem } from "../../props/equipment/AutoMovieArchetypeCareItem";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

/** The cap's authored length, metres. */
const CAP: number = 0.015;

/** A squeeze tube laid along `+Z` with its base end at Z zero. */
export function createSqueezeTubeArchetype(
  params: Omit<AutoMovieArchetypeSqueezeTube.IParams, "model"> &
    Pick<AutoMovieArchetypeCareItem.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSqueezeTube.Affordance,
  AutoMovieArchetypeSqueezeTube.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawCareItem("tube", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, width, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSqueezeTube.Dimension, number>
  >;
  // The body is what the cap leaves of the length, and the cap's radius and
  // grip are shares of the tube's width.
  const body: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { length: 1 } }, { factor: -CAP }] },
    { length },
  );
  const cap: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.3, powers: { width: 1 } }] },
    { width },
  );
  const twist: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.6, powers: { width: 1 } }] },
    { width },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.tube,
    dimensions: dimensions.value,
    parts: [
      {
        id: "body",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, width]),
          from: { part: null },
          to: { part: null, offset: { z: body } },
        },
        color: "#e9e2d0",
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: cap,
          from: { part: "body", align: { y: "max" } },
          to: { part: "body", align: { y: "max" }, offset: { y: CAP } },
        },
        color: "#b9b2a0",
      },
    ],
    stands: true,
    joints: [
      {
        id: "cap",
        kind: "knob",
        at: {
          part: "body",
          align: { y: "max" },
          axes: "model",
          offset: { z: CAP / 2 },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: twist,
        travel: 720,
        carries: ["cap"],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "body",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: body,
      },
      {
        id: "face",
        kind: "socket",
        direction: "along",
        at: {
          part: "body",
          align: { y: "max" },
          axes: "model",
          offset: { z: CAP },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
