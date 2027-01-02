import type { AutoMovieArchetypeDesktopKeyboard } from "../../../../templates/props/AutoMovieArchetypeDesktopKeyboard";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareDesktopKeyboardPart } from "./declareDesktopKeyboardPart";
import { DESKTOP_KEYBOARD_REFERENCE } from "./DESKTOP_KEYBOARD_REFERENCE";
import { KEYBOARD_BLOCKS } from "../handheld-electronics/KEYBOARD_BLOCKS";
import { DESKTOP_KEYBOARD_MODELS } from "../handheld-electronics/DESKTOP_KEYBOARD_MODELS";
import { DESKTOP_KEYBOARD_BUILD } from "../handheld-electronics/DESKTOP_KEYBOARD_BUILD";

export function selectDesktopKeyboardPart(params: AutoMovieArchetypeDesktopKeyboard.IPartParams = {}): IAutoMoviePartAssembly {
  return declareDesktopKeyboardPart(
    { ...params, margin: params.margin ?? DESKTOP_KEYBOARD_REFERENCE.margin, blocks: params.blocks ?? KEYBOARD_BLOCKS.main },
    DESKTOP_KEYBOARD_MODELS,
    { ...DESKTOP_KEYBOARD_BUILD, ...params.build },
  );
}
