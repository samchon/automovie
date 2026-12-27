import type { ICellDress } from "./ICellDress";
import { outline } from "./outline";

/** A straight bar, rib or board within the cell, from place to place along each axis. */
export function block(
  [x, y, z]: readonly [ICellDress.Span, ICellDress.Span, ICellDress.Span],
  axis: ICellDress.Axis = "z",
  radius?: number,
): ICellDress.ILofted {
  const [run, a, b] = { x: [x, z, y], y: [y, x, z], z: [z, x, y] }[axis] as
    [ICellDress.Span, ICellDress.Span, ICellDress.Span];
  const section = outline(a, b, radius);
  return {
    axis,
    sections: run.map((station) => ({ station, outline: section })),
  };
}
