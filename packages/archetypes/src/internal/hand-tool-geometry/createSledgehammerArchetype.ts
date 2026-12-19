import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { combine } from "../model-laws/combine";
import { SLEDGEHAMMER_BANDS } from "./SLEDGEHAMMER_BANDS";
import { SLEDGEHAMMER_HANDLE_RADIUS } from "./SLEDGEHAMMER_HANDLE_RADIUS";
import { SLEDGEHAMMER_HANDLE_WEIGHT } from "./SLEDGEHAMMER_HANDLE_WEIGHT";
import { SLEDGEHAMMER_UNITS } from "./SLEDGEHAMMER_UNITS";

/**
 * A sledgehammer or a pickaxe standing on its head, the handle up `+Y` and the
 * striking end toward `+Z`.
 */
export function createSledgehammerArchetype(
  params: AutoMovieArchetypeSledgehammer.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSledgehammer.Affordance,
  AutoMovieArchetypeSledgehammer.Dimension
> {
  // The height of the head, above which the handle stands.
  const eye: number = 0.08;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSledgehammer.Dimension,
    { kind: AutoMovieArchetypeSledgehammer.Kind }
  >({
    family: "sledgehammer",
    units: SLEDGEHAMMER_UNITS,
    seed,
    fixed: params,
    bands: SLEDGEHAMMER_BANDS,
    choices: {
      kind: {
        value: params.kind ?? "sledgehammer",
        options: { sledgehammer: {}, pickaxe: {} },
      },
    },
    constraints: [
      {
        terms: { mass: 1, headMass: -1, length: -SLEDGEHAMMER_HANDLE_WEIGHT },
        minimum: combine([-SLEDGEHAMMER_HANDLE_WEIGHT, eye]),
        reason: "the whole weighs at least its head and its hickory handle",
      },
    ],
  });
  if (!dimensions.success) return dimensions;
  const { length, head, headMass, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSledgehammer.Dimension, number>
  >;
  const pick: boolean = dimensions.value.choices.kind === "pickaxe";
  return AutoMovieArchetype.compile({
    id: params.id,
    name: pick ? "a pickaxe" : "a sledgehammer",
    dimensions: dimensions.value,
    parts: [
      {
        id: "head",
        shape: pick
          ? { type: "box", width: 0.04, height: eye, depth: 0.56 }
          : { type: "box", width: 0.08, height: eye, depth: head },
        color: "#5c6066",
        mass: headMass,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: SLEDGEHAMMER_HANDLE_RADIUS,
          // Up from the head's eye to the overall length.
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        width: pick ? 0.02 : 0.08,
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
        aperture: combine([2, SLEDGEHAMMER_HANDLE_RADIUS]),
        // The handle the hands hold, above the head.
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
