import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { VALVE_BANDS } from "./VALVE_BANDS";
import { VALVE_MODELS } from "./VALVE_MODELS";
import { VALVE_UNITS } from "./VALVE_UNITS";

const IRON: string = "#4d5357";

/**
 * Estimates no source read gives: the pipe stub's length either side of the
 * valve as a share of its height, the handwheel rim's thickness in metres, and
 * the bonnet's diameter as a share of the bore.
 */
const RUN: number = 0.5;
const RIM: number = 0.02;
const BONNET: number = 1.4;

/** A gate valve on a pipe, opened and closed by its handwheel. */
export function createValve(
  params: AutoMovieArchetypeValve.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeValve.Affordance,
  AutoMovieArchetypeValve.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeValve.Dimension,
    { model: AutoMovieArchetypeValve.Model }
  >({
    family: "valve",
    units: VALVE_UNITS,
    seed,
    fixed: params,
    bands: VALVE_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          "4in": { figures: VALVE_MODELS["4in"] },
          "6in": { figures: VALVE_MODELS["6in"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { bore, height, wheel, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeValve.Dimension, number>
  >;
  // A measure of the valve as a law of its model's figures.
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, { bore, height, wheel });
  // The pipe's axis, a bore's radius up, and the bonnet's top.
  const axis: number = law([{ factor: 0.5, powers: { bore: 1 } }]);
  const middle: number = law([
    { factor: 0.25, powers: { bore: 1 } },
    { factor: 0.5, powers: { height: 1 } },
  ]);
  const left: number = law([{ factor: -RUN, powers: { height: 1 } }]);
  const right: number = law([{ factor: RUN, powers: { height: 1 } }]);
  const bonnet: number = law([{ factor: 0.5 * BONNET, powers: { bore: 1 } }]);
  const radius: number = law([{ factor: 0.5, powers: { wheel: 1 } }]);

  // The handwheel lies level on the stem's top.
  const hub = { part: "stem", align: { y: "max" }, axes: "model" } as const;
  /** A corner of the handwheel's rim, at a bearing from the front. */
  const corner = (bearing: number): IAutoMovieModelAnchor => ({
    ...hub,
    turn: { y: bearing },
    reach: { x: radius },
  });
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeValve.Affordance,
    AutoMovieArchetypeValve.Dimension
  >({
    id: params.id,
    name: `gate valve ${dimensions.value.choices.model}`,
    dimensions: dimensions.value,
    parts: [
      {
        id: "pipe",
        shape: {
          type: "strut",
          radius: axis,
          from: { part: null, offset: { x: left, y: axis } },
          to: { part: null, offset: { x: right, y: axis } },
        },
        color: IRON,
        surface: "steel",
      },
      {
        id: "bonnet",
        shape: {
          type: "strut",
          radius: bonnet,
          from: { part: "pipe" },
          to: { part: null, offset: { y: middle } },
        },
        color: IRON,
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: RIM / 2,
          from: { part: "bonnet", align: { y: "max" } },
          // The valve's height open above the pipe's axis.
          to: { part: "pipe", axes: "model", offset: { y: height } },
        },
        color: "#b9bec4",
      },
      {
        id: "rim",
        shape: {
          type: "strut",
          radius: RIM / 2,
          from: corner(45),
          to: corner(-45),
        },
        color: "#c8102e",
      },
    ],
    // The rim is four sides of a square a quarter turn apart.
    repeats: [
      {
        parts: ["rim"],
        course: { type: "circle" },
        count: 4,
        first: 1,
      },
    ],
    joints: [
      {
        id: "wheel",
        kind: "wheel",
        at: hub,
        carries: [],
        grip: "power",
        radius,
      },
    ],
    physics: { mass, material: "steel", rests: "steel" },
  });
}
