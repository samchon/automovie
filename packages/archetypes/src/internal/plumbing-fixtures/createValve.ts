import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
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

/** The four straight pieces the handwheel's rim is drawn with. */
const PIECES = [1, 2, 3, 4] as const;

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
  const axis: number = bore / 2;
  const top: number = axis + height;

  /** A corner of the handwheel's rim, counted round from the front left. */
  const corner = (k: number): IAutoMovieModelAnchor => ({
    part: null,
    offset: { y: top },
    turn: { y: 45 - 90 * k },
    reach: { x: wheel / 2 },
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
          from: { part: null, offset: { x: -RUN * height, y: axis } },
          to: { part: null, offset: { x: RUN * height, y: axis } },
        },
        color: IRON,
        surface: "steel",
      },
      {
        id: "bonnet",
        shape: {
          type: "strut",
          radius: BONNET * axis,
          from: { part: null, offset: { y: axis } },
          to: { part: null, offset: { y: top / 2 } },
        },
        color: IRON,
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: RIM / 2,
          from: { part: null, offset: { y: top / 2 } },
          to: { part: null, offset: { y: top } },
        },
        color: "#b9bec4",
      },
      ...PIECES.map(
        (k): IAutoMovieModelElement => ({
          id: `rim-${k}`,
          shape: {
            type: "strut",
            radius: RIM / 2,
            from: corner(k),
            to: corner(k + 1),
          },
          color: "#c8102e",
        }),
      ),
    ],
    joints: [
      {
        id: "wheel",
        kind: "wheel",
        at: { part: null, offset: { y: top } },
        carries: [],
        grip: "power",
        radius: wheel / 2,
      },
    ],
    physics: { mass, material: "steel", rests: "steel" },
  });
}
