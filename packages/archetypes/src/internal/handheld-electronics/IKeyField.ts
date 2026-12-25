import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

/** The keys of some blocks together, in pitches from the middle of the rectangle round them. */
export interface IKeyField extends Readonly<Record<"width" | "depth", number>> {
  readonly keys: readonly IKeyField.IKey[];

  /** The border of each block, counterclockwise with `row` upward. */
  readonly blocks: readonly (readonly IKeyField.IPoint[])[];
}
export namespace IKeyField {
  export interface IPoint {
    /** Its place toward `+X`. */
    readonly x: number;

    /** Its place toward the typist (`+Z`). */
    readonly row: number;
  }

  /** A rectangle about its middle. */
  export interface IRectangle extends IPoint {
    readonly width: number;
    readonly depth: number;
  }

  export interface IKey extends IRectangle {
    readonly name: AutoMovieArchetypeDesktopKeyboard.KeyName;

    /** The character that it types, or its name. */
    readonly site: AutoMovieArchetypeDesktopKeyboard.Key | AutoMovieArchetypeDesktopKeyboard.NamedKey;
  }
}
