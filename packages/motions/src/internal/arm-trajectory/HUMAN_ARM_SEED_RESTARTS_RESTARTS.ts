/**
 * The measured basin radius, a share of each coordinate's range.
 */
const HUMAN_ARM_SEED_RESTARTS_BASIN: number = 0.5;

/**
 * The probability the restarts reach a basin.
 */
const HUMAN_ARM_SEED_RESTARTS_SUCCESS: number = 0.95;

/**
 * The restarts' count: `⌈ln(1 − SUCCESS) / ln(1 − v)⌉`, `v` the volume of the
 * 7-dimensional ball of radius `BASIN`, `π^3.5 / Γ(4.5) · BASIN^7`.
 */
export const HUMAN_ARM_SEED_RESTARTS_RESTARTS: number = Math.ceil(
  Math.log(1 - HUMAN_ARM_SEED_RESTARTS_SUCCESS) /
    Math.log(
      1 - (Math.PI ** 3.5 / ((105 / 16) * Math.sqrt(Math.PI))) * HUMAN_ARM_SEED_RESTARTS_BASIN ** 7,
    ),
);
