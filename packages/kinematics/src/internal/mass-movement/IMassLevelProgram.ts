import type { IMassProgram } from "./IMassProgram";
import type { IMassStep } from "./IMassStep";

/**
 * The program of the level movement.
 *
 * Unknown `4 k` to `4 k + 3` are place and speed along x and place and speed along z at
 * knot `k`, right after what joins or pushes there.
 */
export interface IMassLevelProgram extends IMassProgram {
  /**
   * Unknown x of the press point at the begin and the end of each piece, told from the
   * drift of the contacts. Its z is the next unknown. `null` in a flight.
   */
  readonly presses: readonly (readonly [begin: number, end: number] | null)[];

  /** How the state inside each piece follows from its unknowns. */
  readonly steps: readonly ((at: number) => IMassStep)[];
}
