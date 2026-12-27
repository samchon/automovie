import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { grooves } from "../detail-forms/grooves";
import { ringForm } from "../detail-forms/ringForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The shell of a box cutter, and the wheels, pins and frame of a tape gun. */
export const PACKING_TOOL_DRESS: readonly IDetailForm.Row[] = [
  // Grooves for the fingers, told in the thickness of the shell.
  [/^body$/, workedEdge("y", [
    [0, 0.06], [0.008, 0.02], [0.02, 0], ...grooves(0.12, 0.42, 7, 0.045, 0).map((
      [inset, at],
    ) => [at, inset] as const),
    [0.98, 0], [0.992, 0.02], [1, 0.06],
  ])],
  [/^plate$/, workedEdge("z", [[0, 0.3], [0.12, 0.08], [0.25, 0], [0.75, 0], [0.88, 0.08], [1, 0.3]])],
  // A moulded wheel: two rims, and a thin web between them round its bearing.
  [/^hub$/, ringForm([
    [0, 0], [0.16, 0], [0.18, 0.2], [0.86, 0.2], [0.88, 0], [0.98, 0], [1, 0.01], [1, 0.99], [0.98, 1], [0.88, 1],
    [0.86, 0.8], [0.18, 0.8], [0.16, 1], [0, 1],
  ])],
  [/^roller$/, ROUND_DRESSES.easedRing],
  [/^(axle|pin)$/, ROUND_DRESSES.bar],
];
