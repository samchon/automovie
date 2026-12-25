import type { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";

/**
 * One estimated pair of an adult's chopsticks, metres, degrees and kilograms;
 * no pair was measured.
 */
export const CHOPSTICKS_SIZE: Readonly<
  Omit<AutoMovieArchetypeChopsticks.ISize, "hold">
> = {
  length: 0.24,
  diameter: 0.006,
  gripLength: 0.06,
  spread: 12,
  mass: 0.02,
};
