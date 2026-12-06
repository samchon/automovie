import { IAutoMovieCompiledShotSource, IAutoMovieVector3 } from "@automovie/interface";
import type { ISoundSubjectSample } from "../spatial-sound/ISoundSubjectSample";
import { add } from "../vectors/vector3/add";
import { create } from "../vectors/vector3/create";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ISoundMass } from "./ISoundMass";

/*
 * Where an event's sound comes from, how much of it there is, and how far it is
 * spread: the extended incoherent source its subjects add up to. Each subject
 * is sampled as a source by sampleSoundSubject, which owns a group's own
 * uniform-box radius.
 *
 * ## Combining subjects
 *
 * The model treats each member as one equal, mutually uncorrelated source and
 * combines subject centroids by member count.
 *
 * Given each modeled group variance, the parallel-axis identity combines it:
 *
 *     variance = sum_i n_i * (variance_i + |centroid_i - centroid|^2) / sum_i n_i
 *
 * Throwing when nothing resolves also covers the degenerate group: a subject
 * table that names only empty sets contributes no sources, and no sources is
 * silence, which is a contradiction in an event the contract says is audible.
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
        add(
          sum,
          scale(mass.centroid, mass.count),
        ),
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
