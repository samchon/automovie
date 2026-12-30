import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

/** The keys of some blocks together, in pitches from the middle of the rectangle round them. */
export interface IKeyField extends Readonly<Record<"width" | "depth", IKeyField.Pitches>> {
  readonly keys: readonly IKeyField.IKey[];

  /** One opening per stated row. The compiler joins touching rows. */
  readonly rows: readonly IKeyField.IRectangle[];
}
export namespace IKeyField {
  export type Pitches = IAutoMovieModelDeclaration.IExpression<never>;

  export interface IPoint {
    /** Its place toward `+X`. */
    readonly x: Pitches;

    /** Its place toward the typist (`+Z`). */
    readonly row: Pitches;
  }

  /** A rectangle about its middle. */
  export interface IRectangle extends IPoint {
    readonly width: Pitches;
    readonly depth: Pitches;
  }

  export interface IKey extends IRectangle {
    readonly name: AutoMovieArchetypeDesktopKeyboard.KeyName;

    /** A character key receives a one-pitch target, even on a wider cap. */
    readonly character: boolean;

    /** The character that it types, or its name. */
    readonly site: AutoMovieArchetypeDesktopKeyboard.Key | AutoMovieArchetypeDesktopKeyboard.NamedKey;
  }
}
