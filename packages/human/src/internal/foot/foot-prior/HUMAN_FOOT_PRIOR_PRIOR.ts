import type { IHumanFootPrior } from "../../digit/IHumanFootPrior";

/**
 * The foot's places and toes in normalized foot coordinates.
 *
 * `first` is ANSUR II's and `cascade` Maestro's. The rest are ESTIMATES: the mean of two bodies,
 * the average young woman and man of MakeHuman. The joints are those of
 * its rig, and a toe's middle lies halfway between the skin above and below it. The malleoli are
 * the sides of the cut across the shank through the ankle's centre.
 *
 * @reference MakeHuman community, MPFB2, src/mpfb/data at d9648f3257a0b9712281d466245f30d656250154 (CC0); https://github.com/makehumancommunity/mpfb2
 */
export const HUMAN_FOOT_PRIOR_PRIOR: IHumanFootPrior.IPrior = {
  ankle: [0.2198, 0.264],
  heel: 0.3476,
  first: 0.74,
  cascade: [0, 3.3, 6.5, 12],
  toes: [
    {
      tip: [1, 0.3424],
      head: 0.1986,
      height: 0.0789,
      pad: [0.9444, 0.3002, 0.0474],
      breadth: 0.2522,
      depth: 0.8212,
      pulp: 1.0626,
      joints: [0.4664],
    },
    {
      tip: [0.9842, 0.5515],
      head: 0.4459,
      height: 0.0729,
      pad: [0.9505, 0.5367, 0.05],
      breadth: 0.1467,
      depth: 1.0179,
      pulp: 1.0566,
      joints: [0.402, 0.6558],
    },
    {
      tip: [0.941, 0.6943],
      head: 0.6119,
      height: 0.0726,
      pad: [0.9114, 0.6865, 0.0486],
      breadth: 0.1477,
      depth: 1.0333,
      pulp: 0.9993,
      joints: [0.4133, 0.6989],
    },
    {
      tip: [0.8772, 0.8408],
      head: 0.7628,
      height: 0.0722,
      pad: [0.8509, 0.8287, 0.0582],
      breadth: 0.1454,
      depth: 1.1693,
      pulp: 1.0495,
      joints: [0.4099, 0.7141],
    },
    {
      tip: [0.8086, 0.9435],
      head: 0.8997,
      height: 0.075,
      pad: [0.7811, 0.9328, 0.0568],
      breadth: 0.141,
      depth: 0.9749,
      pulp: 0.9255,
      joints: [0.3264, 0.6104],
    },
  ],
  malleoli: { lateral: [0.1873, 0.6229], medial: [0.2259, 0.0215] },
};
