import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { combine } from "../model-laws/combine";
import { RAKE_BANDS } from "./RAKE_BANDS";
import { RAKE_UNITS } from "./RAKE_UNITS";

/**
 * A garden rake or a hoe: a crosswise head on a long handle, the tines or the
 * blade toward `+Z`. It stands on its tines; a hoe's blade reaches below the
 * head, which therefore stands higher.
 */
export function createRakeArchetype(
  params: AutoMovieArchetypeRake.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRake.Affordance,
  AutoMovieArchetypeRake.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRake.Dimension,
    { kind: AutoMovieArchetypeRake.Kind }
  >({
    family: "rake",
    units: RAKE_UNITS,
    seed,
    fixed: params,
    bands: RAKE_BANDS,
    choices: {
      kind: { value: params.kind ?? "rake", options: { rake: {}, hoe: {} } },
    },
  });
  if (!dimensions.success) return dimensions;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeRake.Dimension, number>
  >;
  const { length, width, mass } = values;
  const hoe: boolean = dimensions.value.choices.kind === "hoe";
  const head: number = 0.03;
  const tines: number = 0.08;
  const radius: number = 0.014;
  // A hoe's 10 cm blade tops out with the head.
  const blade: number = hoe ? 0.1 : 0.01;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: hoe ? "a hoe" : "a garden rake",
    dimensions: dimensions.value,
    parts: [
      {
        id: "head",
        shape: { type: "box", width, height: head, depth: head },
        color: "#5c6066",
        share: 0.35,
      },
      {
        id: "tines",
        shape: { type: "box", width, height: blade, depth: tines },
        color: "#5c6066",
        share: 0.15,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
        color: "#b98d5b",
        share: 0.5,
      },
    ],
    connections: [
      {
        // Raised until the blade under the head stands on the origin.
        parent: { part: null, stands: { part: "tines", align: { y: "min" } } },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: {
          part: "head",
          align: { y: "min", z: "max" },
          offset: { y: hoe ? head : blade },
        },
        child: { part: "tines", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: 0.005, z: combine([1, tines], [0.5, head]) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: combine([2, radius]),
        // The hands' bar is the handle above the head.
        length: {
          between: [
            { part: "handle", align: { y: "min" } },
            { part: "handle", align: { y: "max" } },
          ],
        },
      },
    ],
    physics: { mass, material: "steel" },
  });
}
