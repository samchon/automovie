import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

/** The keys of some blocks together, in pitches from the middle of the rectangle round them. */
export interface IKeyField extends Readonly<Record<"width" | "depth", number>> {
  readonly keys: readonly IKeyField.IKey[];

  /** The rectangle round each block. */
  readonly blocks: readonly IKeyField.IRectangle[];
}
export namespace IKeyField {
  export interface IRectangle {
    /** Its middle toward `+X`. */
    readonly x: number;

    /** Its middle toward the typist (`+Z`). */
    readonly row: number;
    readonly width: number;
    readonly depth: number;
  }

  export interface IKey extends IRectangle {
    readonly name: AutoMovieArchetypeDesktopKeyboard.KeyName;

    /** The character that it types, or its name. */
    readonly site: AutoMovieArchetypeDesktopKeyboard.Key | AutoMovieArchetypeDesktopKeyboard.NamedKey;
  }
}
