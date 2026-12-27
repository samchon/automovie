import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";

/** A cap seen from its side: a ridge for the mark between two hollows for the finger. */
const RIDGED: IDetailForm.Outline = [
  [-1, -1],
  [0.62, -0.95],
  [0.7, -0.85],
  [0.7, -0.72],
  [0.45, -0.5],
  [0.6, -0.26],
  [0.94, -0.2],
  [1, -0.14],
  [1, 0.14],
  [0.94, 0.2],
  [0.6, 0.26],
  [0.45, 0.5],
  [0.7, 0.72],
  [0.7, 0.85],
  [0.62, 0.95],
  [-1, 1],
];
const CAP: IDetailForm.Dress = plateForm("x", RIDGED, [], {
  inset: 0.05,
  run: 0.08,
});

/** A rectangle with cut corners, by the shares that a corner takes from each half side. */
const cornered = (u: number, v: number): IDetailForm.Outline =>
  ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).flatMap(([x, y]) => {
    const corner = [[x, y * (1 - v)], [x * (1 - 0.3 * u), y * (1 - 0.3 * v)], [x * (1 - u), y]] as const;
    return x === y ? corner : [...corner].reverse();
  });

const CUE: IDetailForm.Dress = plateForm("y", cornered(0.3, 0.3), [], {
  inset: 0.08,
  run: 0.12,
});

/** The housing with its seam, the ridged fader caps and the round-cornered cue buttons. */
export const DJ_DRAWINGS = [
  {
    part: "console",
    // Two shells that meet in a seam round the housing.
    form: piecedForm(
      { dress: plateForm("y", cornered(0.076, 0.048), [], { inset: 0.02, run: 0.3 }), size: [0.996, 0.5, 0.994], at: [0, -0.25, 0] },
      { dress: plateForm("y", cornered(0.076, 0.048), [], { inset: 0.01, run: 0.1 }), size: [1, 0.48, 1], at: [0, 0.26, 0] },
    ),
  },
  { part: "channelFaderLeftCap", form: CAP },
  { part: "channelFaderRightCap", form: CAP },
  {
    part: "crossfaderCap",
    form: plateForm("z", [...RIDGED].reverse().map(([up, along]) => [along, up]), [], { inset: 0.05, run: 0.08 }),
  },
  { part: "cueLeftCap", form: CUE },
  { part: "cueRightCap", form: CUE },
] as const;
