import { AutoMovieCoreGravity } from "@automovie/core";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { ofQuadrupedGaitArchetype } from "./ofQuadrupedGaitArchetype";
import { rangeQuadrupedGaitArchetype } from "./rangeQuadrupedGaitArchetype";
import { scaleQuadrupedGaitArchetype } from "./scaleQuadrupedGaitArchetype";

/*
 * Where a quadruped changes gait with its speed: each gait is changed into from
 * the one below at the change point its species' rule
 * (`IAutoMovieGaitTable.IChange`) gives, worked from the animal's own
 * dimensions, and past each point by the species' gap that keeps the gait from
 * flickering. A stated speed is an inclusive boundary; the other rules keep a
 * strict upward boundary.
 */
/**
 * The speed at which an animal changes between two neighbouring gaits.
 * @param species The species.
 * @param low The slower gait.
 * @param high The faster gait, the next in the species' order.
 * @param dimensions The animal's dimensions: its withers height and mass are
 * read.
 * @param hip The animal's hip joint's height above the ground at rest,
 * metres, the leg's length a Froude number is taken on.
 * @returns The change point, metres per second.
 */
export function pointQuadrupedChange(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  low: AutoMovieArchetypeQuadrupedGait.Gait,
  high: AutoMovieArchetypeQuadrupedGait.Gait,
  dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
  >,
  hip: number,
): number {
  // Every gait but the slowest states how it is changed into.
  const rule: IAutoMovieGaitTable.IChange =
    ofQuadrupedGaitArchetype(species, high).change!;
  if (rule.type === "froude")
    return Math.sqrt(rule.froude * AutoMovieCoreGravity.STANDARD * hip);
  if (rule.type === "mass")
    return rule.speed * (dimensions.mass! / rule.mass) ** rule.exponent;
  if (rule.type === "speed")
    return (
      rule.speed *
      scaleQuadrupedGaitArchetype(species, dimensions.withersHeight!)
    );
  const a: AutoMovieArchetypeQuadrupedGait.IRangeResult =
    rangeQuadrupedGaitArchetype(species, low, dimensions.withersHeight!);
  const b: AutoMovieArchetypeQuadrupedGait.IRangeResult =
    rangeQuadrupedGaitArchetype(species, high, dimensions.withersHeight!);
  return (
    (Math.max(a.minimum, b.minimum) + Math.min(a.maximum, b.maximum)) / 2
  );
}
