import type { IHumanLoftPart } from "../IHumanLoftPart";

/**
 * Hollow for the eyeball and its tear film.
 *
 * Up, down and forward it is the eyeball's radius of `humanEyeGlobeDimensions`,
 * 12.0, and 0.2 for the film. To the sides it keeps the 15.2 of the recovered
 * hollow and so reaches both corners of the lids. The front keeps its recovered
 * place, 15.2 before a middle at z = 90.76, which puts the middle of the eye at
 * 90.76 + 15.2 - 12.2 = 93.76.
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
