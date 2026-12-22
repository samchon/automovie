import type { IHumanLoftPart } from "../IHumanLoftPart";

export const HUMAN_LOFT_LIP_SLIT: IHumanLoftPart = {
  path: [
    { joint: "head" },
  ],
  front: [0, 0, 1],
  symmetric: "along",
  detail: 0.35,
  profiles: [
    {
      plane: {
        type: "placed", origin: [0, -17.24, 101.25],
        side: [0, 0, -1], front: [0, 1, 0],
      },
      points: [
        [-6.5, 0], [-4.6, 0.28], [0, 0.4], [4.59, 0.28], [6.5, 0], [4.59, -0.29], [0, -0.4],
        [-4.6, -0.29],
      ],
    },
    {
      plane: {
        type: "placed", origin: [8, -16.74, 100.64],
        side: [0, 0, -1], front: [0, 1, 0],
      },
      points: [
        [-6.5, 0], [-4.6, 0.27], [0, 0.37], [4.6, 0.27], [6.5, 0], [4.6, -0.26], [0, -0.37],
        [-4.6, -0.26],
      ],
    },
    {
      plane: {
        type: "placed", origin: [15.5, -17.8, 97.47],
        side: [0, 0, -1], front: [0, 1, 0],
      },
      points: [
        [-6.5, 0], [-4.59, 0.21], [0, 0.29], [4.6, 0.21], [6.5, 0], [4.6, -0.21], [0, -0.29],
        [-4.59, -0.21],
      ],
    },
    {
      plane: {
        type: "placed", origin: [19, -18.56, 96.24],
        side: [0, 0, -1], front: [0, 1, 0],
      },
      points: [
        [-6.5, 0], [-4.6, 0.17], [0, 0.24], [4.6, 0.17], [6.5, 0], [4.6, -0.17], [0, -0.24],
        [-4.6, -0.17],
      ],
    },
  ],
  ends: { end: [20, -18.56, 96.24] },
};
