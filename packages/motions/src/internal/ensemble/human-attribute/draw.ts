import type {
  IAutoMovieMotionHumanAttribute,
  IAutoMovieRandom,
} from "@automovie/interface";

import { normal as humanSkillNormal } from "../../striking-timing/human-skill/normal";
import { stream as humanAttributeStream } from "./stream";

/*
 * A group member's attributes: the named qualities a group's distribution gives
 * each member a number of, and the keyed draws that give them.
 *
 * An attribute is a value in [0, 1]: `discipline` (drill and steadiness, 1 the
 * best drilled), `fatigue` (0 fresh, 1 spent) and `morale` (0 broken, 1
 * steady). A group states each as a distribution (`IDistribution`); each member
 * draws its own value from a stream keyed by the chain seed, the ensemble's id,
 * the member's index and the name drawn, so adding a member or an attribute
 * leaves every other draw bit-identical (the keyed streams of
 * `HumanSkill.stream`, Salmon et al. 2011). What an attribute moves is
 * `HUMAN_ATTRIBUTE_EFFECTS`'s; an attribute never decides an outcome.
 */

/**
 * One member's value of a quantity drawn from a distribution, clipped to [0,
 * 1].
 *
 * @param seed The chain seed.
 * @param ensemble The ensemble's id.
 * @param index The member's index.
 * @param name The quantity drawn.
 * @param distribution The group's distribution.
 * @returns The value, in [0, 1].
 * @throws {Error} When the mean lies outside [0, 1] or the spread is
 * negative.
 */
export function draw(
  seed: string,
  ensemble: string,
  index: number,
  name: string,
  distribution: IAutoMovieMotionHumanAttribute.IDistribution,
): number {
  const { mean, spread } = distribution;
  if (mean < 0 || mean > 1)
    throw new Error(
      `The ${name} distribution's mean ${mean} lies outside [0, 1]`,
    );
  if (spread < 0)
    throw new Error(
      `The ${name} distribution's spread ${spread} is negative`,
    );
  if (spread === 0) return mean;
  const random: IAutoMovieRandom = humanAttributeStream(
    seed,
    ensemble,
    index,
    name,
  );
  const deviate: number =
    distribution.shape === "uniform"
      ? Math.sqrt(3) * (2 * random.float(0) - 1)
      : humanSkillNormal(random, 0);
  return Math.min(1, Math.max(0, mean + spread * deviate));
}
