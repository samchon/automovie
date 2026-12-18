import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";

/** The discrete choices a door is made by. */
export interface IDoorChoices {
  /** Rotation about a hinge or translation along the frame. */
  kind: AutoMovieArchetypeDoor.Kind;

  /** The hinges' side, or the side a sliding leaf runs toward. */
  hinge: "left" | "right";

  /** The leaf's nominal width. */
  nominalWidth: AutoMovieArchetypeDoor.Width;

  /** The leaf's nominal height. */
  nominalHeight: AutoMovieArchetypeDoor.Height;

  /** The leaf's nominal thickness. */
  nominalThickness: AutoMovieArchetypeDoor.Thickness;

  /** A hinged leaf's hardware. */
  hardware?: AutoMovieArchetypeDoor.Hardware;

  /** The backset of a lever, a knob or a sliding door's pull. */
  latchBackset?: AutoMovieArchetypeDoor.Backset;

  /** A lever's style. */
  lever?: AutoMovieArchetypeDoor.Lever;
}
