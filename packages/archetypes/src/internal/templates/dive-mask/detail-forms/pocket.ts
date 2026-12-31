import type { ICellDress } from "./ICellDress";
import { outline } from "./outline";

/** A straight recess or passage across one axis, open where it meets a face of its body. */
export function pocket(
  from: ICellDress.Place,
  to: ICellDress.Place,
  a: ICellDress.Span,
  b: ICellDress.Span,
  radius?: number,
): readonly ICellDress.ISection[] {
  const section = outline(a, b, radius);
  return [
    { station: from, outline: section },
    { station: to, outline: section },
  ];
}
