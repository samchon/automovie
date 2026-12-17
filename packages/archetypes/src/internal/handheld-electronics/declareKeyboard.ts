import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../props/instrument/AutoMovieArchetypeKeyboard";
import { KEYBOARD_HARDWARE_MARGIN } from "./KEYBOARD_HARDWARE_MARGIN";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";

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
  "keys" | "homeRow",
  AutoMovieArchetypeKeyboard.Dimension
> {
  const { width, depth, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKeyboard.Dimension, number>
  >;
  const field: number = ROWS * KEYBOARD_HARDWARE_PITCH;
  const middle: IAutoMovieModelAnchor = {
    part: "base",
    align: { y: "max", z: "max" },
    offset: { z: -(KEYBOARD_HARDWARE_MARGIN + field / 2) },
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
        width: width - 2 * KEYBOARD_HARDWARE_MARGIN,
        depth: field,
      },
      {
        id: "homeRow",
        kind: "surface",
        at: middle,
        width: HOME_KEYS * KEYBOARD_HARDWARE_PITCH,
        depth: KEYBOARD_HARDWARE_PITCH,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
