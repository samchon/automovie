import { difference } from "../authored-measures/difference";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/** A meridian that is the same from both ends, stated from its lower end to its middle. */
export const bothEnds = (rows: IDetailForm.Meridian): IDetailForm.Meridian<IDetailForm.Length<never>> => [
  ...rows,
  ...[...rows].reverse().map(([share, height]) => [share, difference<never>(1, height)] as const),
];
