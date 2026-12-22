import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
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
 * @param palmRestDepth Depth of a palm rest strip in front of the keys, metres;
 *   undefined without one, which leaves the key field where it is.
 */
export function declareKeyboard(
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeKeyboard.Dimension>, "type" | "id" | "location" | "draw">,
  name: string,
  color: string,
  palmRestDepth: number | undefined,
): IAutoMovieModelDeclaration<
  "keys" | "homeRow" | AutoMovieArchetypeKeyboard.Key,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const margin = { dimension: "margin" } as const;
  const field = ROWS * KEYBOARD_HARDWARE_PITCH;
  // The A-through-semicolon centre is 1.75 + 5 pitches from the left
  // edge of the fifteen-pitch block, three quarters left of its centre.
  const home = -0.75 * KEYBOARD_HARDWARE_PITCH;
  const inset = { operator: "-", left: -0.5 * field, right: margin } as const;
  const fieldInset = palmRestDepth === undefined
    ? inset
    : { operator: "-", left: inset, right: palmRestDepth } as const;
  const middle = {
    part: "base",
    align: { y: "max", z: "max" },
    offset: { z: fieldInset },
  } as const;
  return {
    ...header,
    name,
    parts: [{ id: "base", shape: { type: "box", width, height, depth }, color }],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "keys",
        kind: "surface",
        at: middle,
        width: { operator: "-", left: width, right: { operator: "*", left: 2, right: margin } },
        depth: field,
      },
      {
        id: "homeRow",
        kind: "surface",
        at: { ...middle, offset: { z: fieldInset, x: home } },
        width: HOME_KEYS * KEYBOARD_HARDWARE_PITCH,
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
                  x: home + (first + column) * KEYBOARD_HARDWARE_PITCH,
                  z: { operator: "+", left: fieldInset, right: row * KEYBOARD_HARDWARE_PITCH },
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
