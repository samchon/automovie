import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { ringForm } from "../detail-forms/ringForm";

/** The round parts of a tape gun, which a box cutter has none of. */
export const PACKING_TOOL_DRESS: readonly IDetailForm.Row[] = [
  // A moulded wheel: two rims, and a thin web between them round its bearing.
  [/^hub$/, ringForm([
    [0, 0], [0.16, 0], [0.18, 0.2], [0.86, 0.2], [0.88, 0], [0.98, 0], [1, 0.01], [1, 0.99], [0.98, 1], [0.88, 1],
    [0.86, 0.8], [0.18, 0.8], [0.16, 1], [0, 1],
  ])],
  [/^roller$/, ROUND_DRESSES.easedRing],
  [/^(axle|pin)$/, ROUND_DRESSES.bar],
];
