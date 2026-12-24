import type { ILoftLoopCurve } from "./ILoftLoopCurve";

/** A loop's shared phase and its surface in section coordinates. */
export interface IPreparedLoftLoop {
  /** Phases where some section has a corner, increasing. */
  corners: number[];

  /** Phases of all knots of all sections, increasing. */
  knots: number[];

  /** Read the surface at a station in millimetres and a phase of an arc. */
  at: (station: number, phase: number, within: number) => ILoftLoopCurve;
}
