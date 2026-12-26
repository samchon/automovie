import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/** The local height at a share of a cell's height above its lower end. */
export function cellHeight<D extends string>(
  { size, middle }: IDetailForm.ICell<D>,
  share: number,
): IDetailForm.Length<D> {
  const above = scaled(share - 0.5, size.y);
  return middle === undefined ? above : sum(middle, above);
}
