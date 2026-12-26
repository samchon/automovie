/** Section of a left thigh at the fold of the buttock, level and in millimetres. */
export interface IHumanFold {
  /** Way from the middle of the body to the plane at which the thigh ends. */
  readonly clear: number;
  /** Outer side of the skin from the middle of the body. */
  readonly outside: number;
  /** Foremost and hindmost skin. */
  readonly front: number;
  readonly back: number;
  /** Skin to the left and to the front, in a direction from the bone at the seat: 0 degrees to the middle of the body and 90 to the front. */
  readonly at: (turn: number) => readonly [left: number, ahead: number];
}
