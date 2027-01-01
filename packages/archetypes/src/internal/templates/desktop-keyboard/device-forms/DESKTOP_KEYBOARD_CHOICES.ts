import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeDesktopKeyboard } from "../../../../templates/props/AutoMovieArchetypeDesktopKeyboard";
import { DESKTOP_KEYBOARD_MODELS } from "../handheld-electronics/DESKTOP_KEYBOARD_MODELS";

export const DESKTOP_KEYBOARD_CHOICES = { model: kindsOf<AutoMovieArchetypeDesktopKeyboard.Model>(DESKTOP_KEYBOARD_MODELS) } as const;
