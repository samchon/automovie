import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A cut stone, a melon bead and the tapered prongs of a hairpin. */
export const JEWELRY_DRESS: readonly IDetailForm.Row[] = [
  // A brilliant with sixteen sides: a pavilion, a girdle and a table toward the viewer.
  [/^stone$/, piecedForm({
    dress: ribbedForm(16, [[0, 1]], [[0, 0.08, 0.08], [0.58, 0.98, 0.98], [0.62, 1, 1], [0.68, 1, 1], [0.86, 0.84, 0.84], [1, 0.58, 0.58]]),
    size: [1, 1, 1],
    turn: { x: 90 },
  })],
  // Twelve lobes between two caps.
  [/^ornament$/, ribbedForm(12, [[0, 0], [0.25, 0.7], [0.5, 1], [0.75, 0.7]], [
    [0, 0.12, 0.12], [0.02, 0.3, 0.3], [0.07, 0.44, 0.5], [0.18, 0.68, 0.77], [0.34, 0.86, 0.95], [0.5, 0.91, 1],
    [0.66, 0.86, 0.95], [0.82, 0.68, 0.77], [0.93, 0.44, 0.5], [0.98, 0.3, 0.3], [1, 0.12, 0.12],
  ])],
  [/Prong$/, turnedForm([
    [0, 0], [0.7, 0, 0.3], [1, 0, 1], [1, 0.5], [0.7, 1, -1.4], [0.4, 1, -0.3], [0, 1],
  ])],
];
