/*
 * The door's supported kinds, hardware and measurements.
 */
export namespace createDoorMeasures {
  /*
   * The kinds of door.
   */
  export type Kind = "hinged" | "sliding";

  /*
   * What a hand operates a hinged door by: a lever or a knob that draws a latch,
   * or a push plate and a pull bar on a door without one.
   */
  export type Hardware = "lever" | "knob" | "plate";

  /** The `PLATE`. */
  export interface IPlate {
    width: number;
    height: number;
  }

  /** The `PULL`. */
  export interface IPull {
    length: number;
    clearance: number;
  }
}
