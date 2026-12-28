import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a framed hinged or sliding door as a reusable part. */
export interface IDeclareDoorPartParams
  extends Partial<Record<AutoMovieArchetypeDoor.Dimension, PartMeasure>> {
  /** Hinged (default) or sliding leaf motion. */
  readonly kind?: AutoMovieArchetypeDoor.Kind;

  /** Hinge side (or slide direction) as seen from `+Z`. Default `"right"`. */
  readonly hinge?: "left" | "right";

  /** Hinged leaf hardware (`"lever"`, `"knob"`, `"plate"`). Default `"lever"`. */
  readonly hardware?: AutoMovieArchetypeDoor.Hardware;

  /** Optional deadbolt lock for hinged doors. */
  readonly deadbolt?: AutoMovieArchetypeDoor.IDeadbolt;

  /** Nominal leaf width from ANSI/SDI A250.8. Default `"3ft0in"`. */
  readonly nominalWidth?: AutoMovieArchetypeDoor.Width;

  /** Nominal leaf height from ANSI/SDI A250.8. Default `"6ft8in"`. */
  readonly nominalHeight?: AutoMovieArchetypeDoor.Height;

  /** Nominal leaf thickness from ANSI/SDI A250.8. Default `"1-3/4in"`. */
  readonly nominalThickness?: AutoMovieArchetypeDoor.Thickness;

  /** Cylindrical lock backset from Schlage ND. Default `"2-3/4in"`. */
  readonly latchBackset?: AutoMovieArchetypeDoor.Backset;

  /** Schlage ND lever style. Default `"ATH"`. */
  readonly lever?: AutoMovieArchetypeDoor.Lever;

  /** Frame and hardware build parameters over `DOOR_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeDoor.IBuild>;

  /** Color overrides over `DOOR_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeDoor.Colored, string>>
  >;
}
