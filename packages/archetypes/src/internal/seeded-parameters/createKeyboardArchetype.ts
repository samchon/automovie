import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeDesktopKeyboard } from "../../props/AutoMovieArchetypeDesktopKeyboard";

import { createLaptop } from "../handheld-electronics/createLaptop";

import { AutoMovieArchetypeKeyboard } from "../../props/AutoMovieArchetypeKeyboard";

/** Reads a saved desktop keyboard or laptop recipe. */
export function createKeyboardArchetype(
  params: AutoMovieArchetypeKeyboard.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const kind: AutoMovieArchetypeKeyboard.Kind = params.kind;

  // The saved model union is wider than each producer's model table.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeKeyboard.Kind,
      (
        params: AutoMovieArchetypeKeyboard.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeKeyboard.Affordance,
        AutoMovieArchetypeKeyboard.Dimension
      >
    >
  > = {
    keyboard: (p, s) =>
      AutoMovieArchetypeDesktopKeyboard.create(
        {
          ...p,
          model: admitVariantOption("keyboard", "model", p.model, [
            "numericKeypad",
            "touchId",
          ] as const),
        },
        s,
      ),
    laptop: (p, s) =>
      createLaptop(
        {
          ...p,
          model: admitVariantOption("keyboard", "model", p.model, [
            "air13",
            "air15",
          ] as const),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
