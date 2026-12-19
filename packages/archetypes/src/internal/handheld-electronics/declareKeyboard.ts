import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { combine } from "../model-laws/combine";
import { KEYBOARD_HARDWARE_MARGIN } from "./KEYBOARD_HARDWARE_MARGIN";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_ROWS } from "./KEYBOARD_HARDWARE_ROWS";

/** Key rows from the space bar to the digits; the home row is the middle one. */
const ROWS: number = 5;

/** Keys a typist's fingers rest on and reach along the home row. */
const HOME_KEYS: number = 10;

/**
 * A level board with its typing edge toward `+Z`. Its key field starts a margin
 * behind that edge and leaves the same margin at each side.
 *
 * @param name The model's readable name.
 * @param color Colour of the board.
 */
export function declareKeyboard(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeKeyboard.Dimension,
    object
  >,
  id: string | undefined,
  name: string,
  color: string,
): IAutoMovieModelDeclaration<
  "keys" | "homeRow" | AutoMovieArchetypeKeyboard.Key,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const { width, depth, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKeyboard.Dimension, number>
  >;
  const field: number = combine([ROWS, KEYBOARD_HARDWARE_PITCH]);
  // The field's middle lies the margin and half the field in from the back.
  const inset: number = combine(
    [-1, KEYBOARD_HARDWARE_MARGIN],
    [-0.5, field],
  );
  const middle: IAutoMovieModelAnchor = {
    part: "base",
    align: { y: "max", z: "max" },
    offset: { z: inset },
  };
  return {
    id,
    name,
    dimensions,
    parts: [{ id: "base", shape: { type: "box", width, height, depth }, color }],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "keys",
        kind: "surface",
        at: middle,
        width: AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { width: 1 } },
              { factor: -2 * KEYBOARD_HARDWARE_MARGIN },
            ],
          },
          dimensions.values as Readonly<
            Record<AutoMovieArchetypeKeyboard.Dimension, number>
          >,
        ),
        depth: field,
      },
      {
        id: "homeRow",
        kind: "surface",
        at: middle,
        width: combine([HOME_KEYS, KEYBOARD_HARDWARE_PITCH]),
        depth: KEYBOARD_HARDWARE_PITCH,
      },
      // Each key's cap is a pitch square at its centre, named by its character.
      ...KEYBOARD_HARDWARE_ROWS.flatMap(({ keys, row, first }) =>
        [...keys].map(
          (key, column) =>
            ({
              id: key as AutoMovieArchetypeKeyboard.Key,
              kind: "surface",
              at: {
                ...middle,
                offset: {
                  x: combine([first + column, KEYBOARD_HARDWARE_PITCH]),
                  z: combine([1, inset], [row, KEYBOARD_HARDWARE_PITCH]),
                },
              },
              width: KEYBOARD_HARDWARE_PITCH,
              depth: KEYBOARD_HARDWARE_PITCH,
            }) as const,
        ),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
