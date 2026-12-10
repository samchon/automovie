import {
  IAutoMovieCompiledShotSource,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoundSubjectSample } from "../spatial-sound/ISoundSubjectSample";
import { add } from "../vectors/vector3/add";
import { create } from "../vectors/vector3/create";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ISoundMass } from "./ISoundMass";

/**
 * Combine an event's sampled subjects into the extended incoherent source they
 * add up to: where the sound comes from, how much of it there is, and how far
 * it is spread.
 *
 * Each member counts as one equal, mutually uncorrelated source, so subject
 * centroids combine by member count. The parallel-axis identity combines each
 * subject's modeled variance:
 *
 *     variance = sum_i n_i * (variance_i + |centroid_i - centroid|^2) / sum_i n_i
 *
 * The sampler of each subject owns a group's own uniform-box radius.
 *
 * @param compiled The compiled shot, which names the shot in the refusal.
 * @param subjects The event's subject ids, named in the refusal.
 * @param current Each subject's current sample, or undefined where it has no
 *   spatial resolution.
 * @returns The combined centroid, member count and variance.
 * @throws When no member resolves, including a subject table that names only
 *   empty sets: no source is silence, which contradicts an event the contract
 *   says is audible.
 */
export function resolveSourceMass(
  compiled: IAutoMovieCompiledShotSource,
  subjects: readonly string[],
  current: readonly (ISoundSubjectSample | undefined)[],
): ISoundMass {
  const resolved: ISoundSubjectSample[] = current.filter(
    (source) => source !== undefined,
  );
  const count: number = resolved.reduce(
    (sum: number, mass: ISoundMass): number => sum + mass.count,
    0,
  );
  if (count === 0)
    throw new Error(
      `Sound event in shot "${compiled.shot.id}" has no spatially resolved subject among ${subjects.join(", ")}.`,
    );
  const centroid: IAutoMovieVector3 = scale(
    resolved.reduce(
      (sum: IAutoMovieVector3, mass: ISoundMass): IAutoMovieVector3 =>
        add(sum, scale(mass.centroid, mass.count)),
      create(),
    ),
    1 / count,
  );
  const variance: number =
    resolved.reduce((sum: number, mass: ISoundMass): number => {
      const offset: number = length(
        subtract(mass.centroid, centroid),
      );
      return sum + mass.count * (mass.variance + offset * offset);
    }, 0) / count;
  return { centroid, count, variance };
}
