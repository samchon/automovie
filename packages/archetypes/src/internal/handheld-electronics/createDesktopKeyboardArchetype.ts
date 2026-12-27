import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { DESKTOP_KEYBOARD_BUILD } from "./DESKTOP_KEYBOARD_BUILD";
import { DESKTOP_KEYBOARD_COLORS } from "./DESKTOP_KEYBOARD_COLORS";
import type { IKeyField } from "./IKeyField";
import { KEYBOARD_BLOCKS } from "./KEYBOARD_BLOCKS";
import { declareKeyboard } from "./declareKeyboard";
import { drawKeyboardHardware } from "./drawKeyboardHardware";
import { layKeys } from "./layKeys";

/** A desktop keyboard with level key blocks whose caps press. */
export function createDesktopKeyboardArchetype(
  params: AutoMovieArchetypeDesktopKeyboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  const build: AutoMovieArchetypeDesktopKeyboard.IBuild = {
    ...DESKTOP_KEYBOARD_BUILD,
    ...params.build,
  };
  const field: IKeyField = layKeys(params.blocks ?? KEYBOARD_BLOCKS.main);
  return declareKeyboard(
    {
      type: "model",
      id: params.id ?? "keyboard",
      location: params.location,
      draw: drawKeyboardHardware(
        "keyboard",
        params,
        { width: field.width * build.pitch, depth: field.depth * build.pitch },
        seed,
      ),
    },
    { name: "keyboard", ...DESKTOP_KEYBOARD_COLORS, ...params.colors },
    build,
    field,
  );
}
