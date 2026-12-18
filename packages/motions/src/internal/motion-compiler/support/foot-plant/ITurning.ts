/**
 * How a planted foot turns: the command, the attitude axis turned, the
 * turn's stops, seconds, and the turn at a key's second, degrees; and, for a
 * heading turn, the pitch the foot rocks by at the same time, degrees.
 */
export interface ITurning {
  command: string;
  axis: "heading" | "pitch";
  stops: readonly number[];
  turn: (t: number) => number;
  pitch?: (t: number) => number;
}
