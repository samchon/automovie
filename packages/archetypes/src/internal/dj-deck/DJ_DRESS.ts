import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The rubber feet, the grooved platters with their dotted rims and the fluted knobs. */
export const DJ_DRESS: readonly IDetailForm.Row[] = [
  [/^foot(Left|Right)(Front|Back)$/, turnedForm([[0.82, 0], [0.96, 0.1], [1, 0.3], [1, 0.8], [0.94, 1]])],
  [/^spindle(Left|Right)$/, turnedForm([[0, 0], [0.92, 0], [1, 0.2], [1, 0.8], [0.92, 1], [0, 1]])],
  [/^eq\w+Shaft$/, ROUND_DRESSES.bar],
  // A mat with a raised edge, a sunken label and the pin in its middle.
  [/^platter(Left|Right)$/, turnedForm([
    [0.98, 0], [1, 0.06], [1, 0.86], [0.97, 0.88], [0.96, 1], [0.44, 1], [0.42, 0.93], [0.07, 0.93], [0.06, 1],
    [0, 1],
  ])],
  [/^platterRim(Left|Right)$/, ribbedForm(72, [[0, 1], [0.4, 1], [0.55, 0], [0.85, 0]], [
    [0, 0.975, 0.975], [0.1, 0.985, 0.985], [0.2, 0.985, 1], [0.8, 0.985, 1], [0.9, 0.985, 0.985], [1, 0.975, 0.975],
  ])],
  [/^eq\w+Knob$/, ribbedForm(18, [[0, 1], [0.35, 1], [0.5, 0], [0.85, 0]], [
    [0, 0.97, 0.97], [0.04, 1, 1], [0.2, 1, 1], [0.24, 0.9, 0.94], [0.92, 0.8, 0.87], [0.97, 0.83, 0.83], [1, 0.8, 0.8],
  ])],
];
