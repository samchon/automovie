/** Section of a left thigh at the fold of the buttock, level and in millimetres. */
export interface IHumanFold {
  /** Horizontal scale of the posterior attachment relative to its estimated span. */
  readonly scale?: number;
  /** Way from the middle of the body to the plane at which the thigh ends. */
  readonly clear: number;
  /** Outer side of the skin from the middle of the body. */
  readonly outside: number;
  /** Foremost and hindmost skin. */
  readonly front: number;
  readonly back: number;
  /** How much of the hip's flat side the section keeps at the plane: 1 all of it, 0 none, where it is round and only touches the plane. */
  readonly flat: number;
  /** The same of the half of the hip at the seat, from which the skin runs down to the fold. */
  readonly seat: Pick<IHumanFold, "outside" | "front" | "back" | "flat">;
  /** How many tapes were laid round trial sections to size it. */
  readonly trials: number;
  /** Skin to the left and to the front, in a direction from the bone at the seat: 0 degrees to the middle of the body and 90 to the front. */
  readonly at: (turn: number) => readonly [left: number, ahead: number];
}
