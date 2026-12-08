/**
 * How a limb fit solves: `ordinary`, the direct fit, or `continuous`, an owned
 * continuous curve's current hinged correction, which continues the seed of
 * the preceding pass or the supplied one.
 */
export type HumanLimbFitPolicy = "ordinary" | "continuous";
