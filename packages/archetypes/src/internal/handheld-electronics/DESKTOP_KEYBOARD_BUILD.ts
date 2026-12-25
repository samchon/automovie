import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { KEY_PITCH } from "./KEY_PITCH";

/** The build of a desktop keyboard. All of it but the pitch is an estimate that an author can state over. */
export const DESKTOP_KEYBOARD_BUILD: AutoMovieArchetypeDesktopKeyboard.IBuild = {
  floor: 0.3,
  proud: 0.2,
  press: 0.2,
  room: 1.5,
  gap: 0.12,
  pitch: KEY_PITCH,
};
