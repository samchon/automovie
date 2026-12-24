import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { createDesktopKeyboardArchetype } from "./createDesktopKeyboardArchetype";
import { createLaptopArchetype } from "./createLaptopArchetype";

/** A saved desktop keyboard or laptop. */
export function createKeyboardArchetype(
  params: AutoMovieArchetypeKeyboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  return params.kind === "laptop"
    ? createLaptopArchetype(params, seed)
    : createDesktopKeyboardArchetype(params, seed);
}
