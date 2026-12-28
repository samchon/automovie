import type { PartWay } from "./PartWay";

/**
 * Turns a frame so that its `+Y` looks one way of the model and its `+X` another.
 *
 * Every part is `0`, `±0.5`, `±√0.5` or `±1`, so the quaternion is exact to a rounding.
 *
 * @param out The way of `+Y`: the axis of a joint, the outside of a contact, the length of a rod.
 * @param along The way of `+X`, square to `out`. Absent, `+x`, or `+z` where `out` lies along `x`.
 */
export function facing(
  out: PartWay,
  along: PartWay = out[1] === "x" ? "+z" : "+x",
): readonly [number, number, number, number] {
  const x: readonly number[] = WAYS[along];
  const y: readonly number[] = WAYS[out];
  const z: readonly number[] = [
    x[1]! * y[2]! - x[2]! * y[1]!,
    x[2]! * y[0]! - x[0]! * y[2]!,
    x[0]! * y[1]! - x[1]! * y[0]!,
  ];
  const [a, b, c]: readonly number[] = [x[0]!, y[1]!, z[2]!];
  // The squares of the four parts, times four.
  const squares: readonly number[] = [
    1 + a! - b! - c!,
    1 - a! + b! - c!,
    1 - a! - b! + c!,
    1 + a! + b! + c!,
  ];
  const most: number = squares.indexOf(Math.max(...squares));
  const half: number = 0.5 * Math.sqrt(squares[most]!);
  const share: number = 0.25 / half;
  // Products of two parts, times four, by the pair of their places.
  const [xy, xz, yz]: readonly number[] = [y[0]! + x[1]!, z[0]! + x[2]!, z[1]! + y[2]!];
  const [xw, yw, zw]: readonly number[] = [y[2]! - z[1]!, z[0]! - x[2]!, x[1]! - y[0]!];
  switch (most) {
    case 0:
      return [half, share * xy!, share * xz!, share * xw!];
    case 1:
      return [share * xy!, half, share * yz!, share * yw!];
    case 2:
      return [share * xz!, share * yz!, half, share * zw!];
    default:
      return [share * xw!, share * yw!, share * zw!, half];
  }
}

const WAYS: Readonly<Record<PartWay, readonly [number, number, number]>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};
