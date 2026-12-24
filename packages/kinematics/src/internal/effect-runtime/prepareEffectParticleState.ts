import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectRecipe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { effectValue } from "./effectValue";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

/** What one particle of a stream is at a second. */
export interface IEffectParticleState {
  /** Seconds since its birth. */
  age: number;

  /** Its drawn lifetime, seconds. */
  lifetime: number;

  /** Its place at birth, world metres. */
  initial: IAutoMovieVector3;

  /** Its velocity at birth, metres per second. */
  velocity: IAutoMovieVector3;

  /** Seconds from its birth to its landing; infinite without one. */
  landing: number;

  /** Whether it lies on the floor. */
  settled: boolean;
}

/**
 * Bind a stream once, to tell whether one of its particles lives at a second,
 * and where it began. A particle that does not live answers `null`.
 */
export function prepareEffectParticleState(
  effect: IAutoMovieCompiledEffect,
): (index: number, time: number) => IEffectParticleState | null {
  const recipe: IAutoMovieEffectRecipe = effect.recipe;
  const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
    recipe.motion.ballistic;
  const retainsStains: boolean = ballistic?.retainStains === true;
  const lifetimeAt: (u: number) => number = prepareLerp(
    recipe.particle.lifetime.min,
    recipe.particle.lifetime.max,
  );
  const xAt: (u: number) => number = prepareLerp(
    effect.bounds.min.x,
    effect.bounds.max.x,
  );
  const yAt: (u: number) => number = prepareLerp(
    effect.bounds.min.y,
    effect.bounds.max.y,
  );
  const zAt: (u: number) => number = prepareLerp(
    effect.bounds.min.z,
    effect.bounds.max.z,
  );
  return (index, time) => {
    const regular: number = index - recipe.emission.burst;
    const spawnTime: number =
      regular < 0
        ? effect.start
        : effect.start + (regular + 1) / recipe.emission.rate;
    const age: number = time - spawnTime;
    const lifetime: number = lifetimeAt(
      effectValue(effect.seed, index, 0x6c696665),
    );
    if (age < 0 || (age >= lifetime && !retainsStains)) return null;
    const initial: IAutoMovieVector3 = {
      x: xAt(effectValue(effect.seed, index, 0x706f7358)),
      y: yAt(effectValue(effect.seed, index, 0x706f7359)),
      z: zAt(effectValue(effect.seed, index, 0x706f735a)),
    };
    const turbulenceAngle: number =
      effectValue(effect.seed, index, 0x74757262) * Math.PI * 2;
    const turbulenceSpeed: number =
      recipe.motion.turbulence * effectValue(effect.seed, index, 0x73706565);
    const velocity: IAutoMovieVector3 = {
      x: recipe.motion.wind.x + Math.cos(turbulenceAngle) * turbulenceSpeed,
      y: recipe.motion.wind.y + recipe.motion.rise,
      z: recipe.motion.wind.z + Math.sin(turbulenceAngle) * turbulenceSpeed,
    };
    if (ballistic?.velocitySpread)
      for (const [axis, domain] of [
        ["x", 0x76737078],
        ["y", 0x76737079],
        ["z", 0x7673707a],
      ] as const)
        velocity[axis] +=
          (effectValue(effect.seed, index, domain) * 2 - 1) *
          ballistic.velocitySpread[axis];
    const landing: number =
      ballistic === undefined
        ? Infinity
        : initial.y < ballistic.floor
          ? 0
          : ballistic.gravity > 0
            ? (velocity.y +
                Math.sqrt(
                  velocity.y ** 2 +
                    2 * ballistic.gravity * (initial.y - ballistic.floor),
                )) /
              ballistic.gravity
            : velocity.y < 0
              ? (ballistic.floor - initial.y) / velocity.y
              : Infinity;
    const settled: boolean = age >= landing;
    // Retention preserves a stain formed by a live particle. An airborne
    // particle that expired before landing cannot reappear on a later seek.
    if (age >= lifetime && (landing >= lifetime || !settled)) return null;
    if (settled && !retainsStains) return null;
    return { age, lifetime, initial, velocity, landing, settled };
  };
}
