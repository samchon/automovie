import type { IComfortPart } from "./IComfortPart";

/** A coordinate whose comfort counts. */
export interface IComfortUse {
  /** Its number in the rig. */
  readonly coordinate: number;

  /** Its comfort as squares, in rising order of its value. */
  readonly parts: readonly IComfortPart[];
}
