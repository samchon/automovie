import type { IFlowerProportions } from "./IFlowerProportions";

/**
 * The daisy's parts that no drawn dimension states. NC State gives a disc up to
 * 0.75 in on a bloom of 1 to 2 in; every value is provisional.
 */
export const FLOWER_PROPORTIONS: Readonly<IFlowerProportions> = {
  leaves: 3,
  disc: 0.375,
  discThickness: 0.003,
  rayThickness: 0.001,
  stemRadius: 0.0015,
  leafThickness: 0.0008,
  leafWidth: 0.2,
  leafWidest: 0.7,
  leafRise: 20,
};
