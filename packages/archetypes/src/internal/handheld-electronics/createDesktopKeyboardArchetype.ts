import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { draw } from "./KeyboardHardware";

import { AutoMovieArchetypeDesktopKeyboard } from "../../props/AutoMovieArchetypeDesktopKeyboard";

export function createDesktopKeyboardArchetype(
  params: AutoMovieArchetypeDesktopKeyboard.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  const { builder, d }: ReturnType<typeof draw<never>> =
    draw<never>("keyboard", params, seed);
  return builder.build(d.mass);
}
