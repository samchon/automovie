import type { IAutoMovieHumanFootPrior } from "@automovie/interface";

/** The constants. */
export const HUMAN_FOOT_PRIOR_PRIOR: IAutoMovieHumanFootPrior.IPrior = {
  yaw: 0.171,
  expected: {
    length: [0.151, 0.154],
    breadth: [0.377, 0.376],
    ankle: [
      [6.0, 0.0348],
      [5.0, 0.0387],
    ],
  },
  ring: 1.4621,
  ankle: [0.211, 0.393],
  first: 0.74,
  cascade: [0, 3.3, 6.5, 12],
  toes: [
    {
      tip: [1, 0.2],
      head: 0.139,
      height: 0.06,
      breadth: 0.274,
      depth: 0.75,
      pulp: 1.1,
      joints: [0.5],
    },
    {
      tip: [0.985, 0.455],
      head: 0.39,
      height: 0.055,
      breadth: 0.177,
      depth: 0.95,
      pulp: 1.02,
      joints: [0.5, 0.75],
    },
    {
      tip: [0.945, 0.63],
      head: 0.586,
      height: 0.05,
      breadth: 0.157,
      depth: 0.95,
      pulp: 1.02,
      joints: [0.5, 0.75],
    },
    {
      tip: [0.89, 0.775],
      head: 0.75,
      height: 0.044,
      breadth: 0.153,
      depth: 0.95,
      pulp: 1.02,
      joints: [0.5, 0.75],
    },
    {
      tip: [0.82, 0.885],
      head: 0.95,
      height: 0.036,
      breadth: 0.139,
      depth: 0.95,
      pulp: 1.02,
      joints: [0.5, 0.75],
    },
  ],
  malleoli: {
    lateral: { height: 1 },
    medial: { height: 1.1 },
  },
  toeDorsal: 0.55,
};
