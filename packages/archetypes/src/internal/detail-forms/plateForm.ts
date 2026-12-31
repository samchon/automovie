import { difference } from "../authored-measures/difference";
import type { IDetailForm } from "./IDetailForm";
import { slabForm } from "./slabForm";

/** A plate cut to its outline seen along an axis, with its edges broken at both faces. */
export function plateForm(
  axis: IDetailForm.Axis,
  outline: IDetailForm.Cut,
  holes: readonly IDetailForm.Cut[] = [],
  /** How the outline draws in at both faces, as shares of itself and of the thickness. */
  { inset, run }: Readonly<Record<"inset" | "run", number>> = {
    inset: 0.06,
    run: 0.15,
  },
): IDetailForm.Dress {
  return slabForm(
    axis,
    outline,
    [
      [0, difference<never>(1, inset)],
      [run, 1],
      [difference<never>(1, run), 1],
      [1, difference<never>(1, inset)],
    ],
    holes,
  );
}
