import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { workedEdge } from "../detail-forms/workedEdge";

/** A cheek of a tape's case with a broken outer edge and a round badge that stands over it. */
const cheek = (
  side: 1 | -1,
  edge: Parameters<typeof workedEdge>[1],
): IDetailForm.Dress => ({
  type: "finish",
  unit: "y",
  bodies: [
    { form: workedEdge("z", edge) },
    {
      form: {
        type: "turned",
        axis: "z",
        meridian: [
          [0.944, 0],
          [1, 0.08],
          [1, 0.92],
          [0.944, 1],
        ],
      },
      size: { x: [0, 0.72], y: 0.72, z: 0.5 },
      at: { x: -0.08, y: 0.04, z: scaled<never>(0.8, side) },
    },
  ],
});

/** The ferrule of a chisel, whose rims are broken, and the case of a measuring tape. */
export const WOODWORKING_TOOL_DRESS: readonly IDetailForm.Row[] = [
  [/^ferrule$/, ROUND_DRESSES.easedRing],
  // The case's side view has its own Z toward -X, so the left cheek shows its lower end.
  [/^caseLeft$/, cheek(-1, [[0, 0.5], [0.2, 0.14], [0.55, 0], [1, 0]])],
  [/^caseRight$/, cheek(1, [[0, 0], [0.45, 0], [0.8, 0.14], [1, 0.5]])],
];
