import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { combine } from "../model-laws/combine";
import { KEYBOARD_HARDWARE_LID } from "./KEYBOARD_HARDWARE_LID";
import { KEYBOARD_HARDWARE_LID_THICKNESS } from "./KEYBOARD_HARDWARE_LID_THICKNESS";
import { declareKeyboard } from "./declareKeyboard";

const COLOR: string = "#8a8d91";

/**
 * A keyboard deck with a lid of the same plan, whose bottom edge meets the
 * deck's rear top edge at the open angle. The lid's face is all screen.
 */
export function declareLaptop(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeKeyboard.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const { width, depth } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKeyboard.Dimension, number>
  >;
  const deck = declareKeyboard(dimensions, id, "laptop", COLOR);
  return {
    ...deck,
    parts: [
      ...deck.parts,
      {
        id: "lid",
        shape: {
          type: "box",
          width,
          height: depth,
          depth: KEYBOARD_HARDWARE_LID_THICKNESS,
        },
        color: COLOR,
      },
    ],
    connections: [
      ...deck.connections!,
      {
        parent: {
          part: "base",
          align: { y: "max", z: "min" },
          turn: { x: combine([1, 90], [-1, KEYBOARD_HARDWARE_LID]) },
        },
        child: { part: "lid", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      ...deck.sites!,
      {
        id: "screen",
        kind: "surface",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
      },
      {
        id: "lid",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: KEYBOARD_HARDWARE_LID_THICKNESS,
        length: AutoMovieCoreModelCompiler.derive(
          { terms: [{ factor: 1 / 3, powers: { width: 1 } }] },
          dimensions.values as Readonly<
            Record<AutoMovieArchetypeKeyboard.Dimension, number>
          >,
        ),
      },
    ],
  };
}
