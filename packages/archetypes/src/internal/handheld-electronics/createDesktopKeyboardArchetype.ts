import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "../../props/AutoMovieArchetypeDesktopKeyboard";
import { drawKeyboardHardware } from "./drawKeyboardHardware";
import type { AutoMovieArchetypeKeyboard } from "../../props/AutoMovieArchetypeKeyboard";

/** A full-size desktop keyboard with a level key field and a marked home row. */
export function createDesktopKeyboardArchetype(
  params: Omit<AutoMovieArchetypeDesktopKeyboard.IParams, "model"> & Pick<AutoMovieArchetypeKeyboard.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  const admitted = drawKeyboardHardware<never>("keyboard", params, seed);
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  return { success: true, value: builder.build(d.mass) };
}
