import {
  type AutoMovieGeometryEnvironment,
  AutoMovieGeometryGravity,
} from "@automovie/geometry";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";

type WaveLaw = NonNullable<
  Parameters<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>[0]["prepareWaves"]
>;

/**
 * Give Geometry the wave law of Physics for the waters of an environment.
 *
 * An environment states no gravity of its own, so its waves run by standard gravity.
 * Geometry places the level of the waves, so the law runs about zero.
 */
export function prepareEnvironmentWaves(
  waves: Parameters<WaveLaw>[0],
): ReturnType<WaveLaw> {
  const prepared = AutoMoviePhysicsFluidWaves.prepare(
    { ...waves, level: 0 },
    AutoMovieGeometryGravity.STANDARD,
  );
  if (!prepared.success) return { ...prepared, value: null };
  const { ground, spectrum } = prepared.value;
  return { ...prepared, value: { height: (second) => ground(second).height, spectrum } };
}
