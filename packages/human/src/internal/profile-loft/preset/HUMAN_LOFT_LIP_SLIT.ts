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
      plane: { type: "placed", origin: [0, -17.24, 101.25], side: [0, 0, -1], front: [0, 1, 0] },
      points: [
        [-6.5, -0.04], [0, 0.38], [4.59, 0.28], [6.5, 0.04], [0, -0.38], [-4.6, -0.28],
      ],
    },
    {
      plane: { type: "placed", origin: [8, -16.75, 100.61], side: [0, 0, -1], front: [0, 1, 0] },
      points: [
        [-6.5, -0.03], [0, 0.36], [4.59, 0.27], [6.5, 0.04], [0, -0.35], [-4.6, -0.26],
      ],
    },
    {
      plane: { type: "placed", origin: [15.5, -17.8, 97.5], side: [0, 0, -1], front: [0, 1, 0] },
      points: [
        [-6.5, -0.03], [0, 0.29], [4.6, 0.21], [6.5, 0.03], [0, -0.27], [-4.59, -0.2],
      ],
    },
    {
      plane: { type: "placed", origin: [19, -18.56, 96.28], side: [0, 0, -1], front: [0, 1, 0] },
      points: [
        [-6.5, -0.02], [0, 0.23], [4.6, 0.17], [6.5, 0.02], [0, -0.23], [-4.59, -0.17],
      ],
    },
  ],
  ends: { end: [20, -18.56, 96.28] },
};
