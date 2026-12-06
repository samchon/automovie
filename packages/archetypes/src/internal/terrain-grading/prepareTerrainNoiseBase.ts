import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieTerrainRecipeReliefNoise,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainBase } from "./ITerrainBase";
import type { ITerrainGradePoint } from "./ITerrainGradePoint";

/**
 * Fractal gradient-noise relief: `base + amplitude * noise(p / wavelength)`
 * over local plan coordinates, so it never leaves the mean plus or minus the
 * amplitude, and the same environment seed reproduces it.
 *
 * @param context The terrain's world placement and seed.
 * @param relief The authored noise relief.
 * @param base The relief's mean world height, metres.
 * @returns The sampled base with its first bake pitch and refinement advice.
 * @throws {Error} When the amplitude or wavelength is not positive, the octaves
 *   fall outside 1 to 8, or the roughness outside (0, 1).
 */
export function prepareTerrainNoiseBase(
  context: IAutoMovieEnvironmentModule.IContext,
  relief: IAutoMovieTerrainRecipeReliefNoise,
  base: number,
): ITerrainBase {
  const origin: IAutoMovieVector3 = context.frame.translation;
  const { amplitude, wavelength }: { amplitude: number; wavelength: number } =
    relief;
  const octaves: number = relief.octaves ?? 4;
  const roughness: number = relief.roughness ?? 0.5;
  if (amplitude <= 0)
    throw new Error(
      `Terrain "${context.id}" requires a positive noise amplitude: ${amplitude}.`,
    );
  if (wavelength <= 0)
    throw new Error(
      `Terrain "${context.id}" requires a positive noise wavelength: ${wavelength}.`,
    );
  if (octaves < 1 || octaves > 8)
    throw new Error(
      `Terrain "${context.id}" requires noise octaves to be an integer from 1 to 8: ${octaves}.`,
    );
  if (roughness <= 0 || roughness >= 1)
    throw new Error(
      `Terrain "${context.id}" requires noise roughness strictly between 0 and 1: ${roughness}.`,
    );
  const noise: (x: number, y: number) => number =
    AutoMovieEngineRandom.createFractalNoise2(
      AutoMovieEngineRandom.deriveSeed(String(context.seed ?? 0), "terrain"),
      octaves,
      roughness,
    );
  const finest: number = wavelength / 2 ** (octaves - 1);
  return {
    rule: undefined,
    // Eight samples per finest wavelength, the rolling relief's rule, before
    // the cell error check refines the lattice.
    pitch: finest / 8,
    sample: ({ x, z }: ITerrainGradePoint): number =>
      base +
      amplitude *
        noise((x - origin.x) / wavelength, (z - origin.z) / wavelength),
    advice: `Its noise relief's finest wavelength is ${finest} m: fewer octaves coarsen the first lattice, and a larger meshTolerance stops its refinement sooner.`,
  };
}
