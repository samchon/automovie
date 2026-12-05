import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { drawKeyboardHardware } from "./drawKeyboardHardware";

import { AutoMovieArchetypeDesktopKeyboard } from "../../props/AutoMovieArchetypeDesktopKeyboard";

/** A full-size desktop keyboard with a level key field and a marked home row. */
export function createDesktopKeyboardArchetype(
  params: AutoMovieArchetypeDesktopKeyboard.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  const { builder, d }: ReturnType<typeof drawKeyboardHardware<never>> =
    drawKeyboardHardware<never>("keyboard", params, seed);
  return builder.build(d.mass);
}
