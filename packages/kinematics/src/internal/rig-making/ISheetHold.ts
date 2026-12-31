import type { AutoMoviePhysicsSheetMechanics } from "@automovie/physics";

/** The one hold of a sheet as its geometry shows it. */
export interface ISheetHold extends AutoMoviePhysicsSheetMechanics.IHold {
  /**
   * Least bending length in metres covered by the strip calculation at rest.
   * The cell factor for deep strips is sampled. This length does not bound general mesh error.
   *
   * It is 0 where the strip analysis applies at every bending length, and `Infinity` outside it.
   */
  readonly derivedFrom: number;
}
