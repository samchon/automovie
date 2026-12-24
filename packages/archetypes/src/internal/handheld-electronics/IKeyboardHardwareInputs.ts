import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";

/** What the draw of a keyboard or a laptop reads from its parameters. */
export interface IKeyboardHardwareInputs
  extends Readonly<
    Partial<Record<AutoMovieArchetypeKeyboard.Dimension, number>>
  > {
  /** Whose sizes these are; a maker's when absent. */
  readonly sizes?: "published" | "specimen";

  /** The maker's model. */
  readonly model?: AutoMovieArchetypeKeyboard.Model;
}
