import type { IObjectPart } from "../object-parts/IObjectPart";

/**
 * The turn that lays a piece's own `+X` and `+Y` along two axes of the object.
 *
 * @param x Where its `+X` goes, one of the six axis directions.
 * @param y Where its `+Y` goes, another one square to it.
 */
export function axisTurn(x: Axis, y: Axis): IObjectPart.Turn & Numbers {
  const z: Axis = [
    x[1] * y[2] - x[2] * y[1],
    x[2] * y[0] - x[0] * y[2],
    x[0] * y[1] - x[1] * y[0],
  ];
  // The four squares of a quaternion from the diagonal of its matrix, the largest one first.
  const squares: Numbers = [
    (1 + x[0] - y[1] - z[2]) / 4,
    (1 - x[0] + y[1] - z[2]) / 4,
    (1 - x[0] - y[1] + z[2]) / 4,
    (1 + x[0] + y[1] + z[2]) / 4,
  ];
  // The products of its components from the sums and differences across the diagonal.
  const xy: number = (x[1] + y[0]) / 4;
  const xz: number = (x[2] + z[0]) / 4;
  const yz: number = (y[2] + z[1]) / 4;
  const xw: number = (y[2] - z[1]) / 4;
  const yw: number = (z[0] - x[2]) / 4;
  const zw: number = (x[1] - y[0]) / 4;
  const rows: readonly Numbers[] = [
    [squares[0], xy, xz, xw],
    [xy, squares[1], yz, yw],
    [xz, yz, squares[2], zw],
    [xw, yw, zw, squares[3]],
  ];
  const largest: number = squares.indexOf(Math.max(...squares));
  const length: number = Math.sqrt(squares[largest]!);
  const [qx, qy, qz, qw] = rows[largest]!;
  return [qx / length, qy / length, qz / length, qw / length];
}

type Axis = readonly [number, number, number];
type Numbers = readonly [number, number, number, number];
