/**
 * How a planted foot turns: the command, the attitude axis turned, the
 * turn's stops, seconds, and the turn at a key's second, degrees.
 */
export interface ITurning {
  command: string;
  axis: "heading" | "pitch";
  stops: readonly number[];
  turn: (t: number) => number;
}
