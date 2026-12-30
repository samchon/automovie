import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** Tape or a strip of leather wound round a handle, between a butt cap and the end of the winding. */
export function woundGrip(turns: number): IDetailForm.Dress {
  return turnedForm([
    [0.9, 0], [1, 0, 0.1], [1, 0, 0.5], [0.95, 0, 0.55],
    ...Array.from({ length: turns }, (_, turn): IDetailForm.Meridian<IDetailForm.Length<never>> =>
      [[1, sum<never>(0.06, quotient<never>(scaled<never>(0.88, turn), turns))], [0.95, sum<never>(0.06, quotient<never>(scaled<never>(0.88, sum<never>(turn, 0.92)), turns))]]).flat(),
    [1, 1, -0.5], [1, 1, -0.1], [0.9, 1],
  ]);
}
