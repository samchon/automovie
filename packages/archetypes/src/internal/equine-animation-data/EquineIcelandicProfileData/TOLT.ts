import { AutoMovieArchetypeEquineGait } from "../../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";

import { row } from "./row";

/**
 * The authored even four beat sequence, continuing support across successive
 * steps.
 */
export const TOLT: AutoMovieArchetypeQuadrupedGait.IGait = {
  ...AutoMovieArchetypeEquineGait.TABLE.gaits.walk!,
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  rows: [
    row(1.5, 659, 85, 295, 326),
    row(2, 587, 71, 262, 285),
    row(2.5, 583, 74, 264, 317),
    row(3, 571, 48, 254, 285),
    row(3.5, 538, 32, 225, 253),
    row(4, 524, 28, 210, 229),
    row(4.5, 501, 28, 194, 207),
    row(5, 486, 21, 184, 194),
    row(5.5, 479, 24, 168, 186),
    row(6, 468, 18, 157, 181),
    row(6.5, 449, 24, 138, 158),
    row(7.5, 422, 10, 119, 139),
  ],
};
