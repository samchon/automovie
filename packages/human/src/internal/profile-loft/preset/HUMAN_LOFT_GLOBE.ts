import type { IHumanLoftPart } from "../IHumanLoftPart";

/**
 * Hollow for the eyeball and its tear film. It follows the ball up, down and
 * forward and reaches further to the two corners of the lids.
 */
export const HUMAN_LOFT_GLOBE: IHumanLoftPart = {
  path: [
    { joint: "leftEye" },
  ],
  front: [0, 0, 1],
  detail: 2.8,
  profiles: [
    {
      plane: { type: "placed", origin: [0, 0, -10.57], side: [1, 0, 0], front: [0, 1, 0] },
      points: [
        [0, 6.1], [5.37, 4.31], [7.6, 0], [5.37, -4.31], [0, -6.1], [-5.37, -4.31], [-7.6, 0], [-5.37, 4.31],
      ],
    },
    {
      plane: { type: "placed", origin: [0, 0, 0], side: [1, 0, 0], front: [0, 1, 0] },
      points: [
        [0, 12.2], [10.75, 8.63], [15.2, 0], [10.75, -8.63], [0, -12.2], [-10.75, -8.63], [-15.2, 0], [-10.75, 8.63],
      ],
    },
    {
      plane: { type: "placed", origin: [0, 0, 10.57], side: [1, 0, 0], front: [0, 1, 0] },
      points: [
        [0, 6.1], [5.37, 4.31], [7.6, 0], [5.37, -4.31], [0, -6.1], [-5.37, -4.31], [-7.6, 0], [-5.37, 4.31],
      ],
    },
  ],
  ends: { start: [0, 0, -12.2], end: [0, 0, 12.2] },
};
