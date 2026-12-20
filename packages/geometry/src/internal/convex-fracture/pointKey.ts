import { type IPoint } from "./IPoint";

export function pointKey({ x, y, z }: IPoint): string {
  return `${x.numerator}/${x.denominator},${y.numerator}/${y.denominator},${z.numerator}/${z.denominator}`;
}
