import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

/** What the draw of a keyboard or a laptop reads from its parameters. */
export interface IKeyboardHardwareInputs
  extends Readonly<
    Partial<Record<AutoMovieArchetypeDesktopKeyboard.Dimension, number>>
  > {
  /** Whose sizes these are; a maker's when absent. */
  readonly sizes?: "published" | "specimen";

  /** The maker's model. */
  readonly model?: string;
}
