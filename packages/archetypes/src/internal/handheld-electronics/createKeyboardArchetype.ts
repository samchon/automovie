import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { KEYBOARD_HARDWARE_COLOR } from "./KEYBOARD_HARDWARE_COLOR";
import { declareKeyboard } from "./declareKeyboard";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/** A saved desktop keyboard, or a saved laptop with its lid fixed open. */
export function createKeyboardArchetype(
  params: AutoMovieArchetypeKeyboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const header = {
    type: "model",
    id: params.id ?? "keyboard",
    location: params.location,
    draw: drawKeyboardHardware(params.kind, params, seed),
  } as const;
  if (params.kind === "laptop") return declareLaptop(header, undefined);
  return declareKeyboard(header, "keyboard", KEYBOARD_HARDWARE_COLOR, undefined);
}
