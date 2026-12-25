import {
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectRecipe,
} from "@automovie/interface";

import type { IEffectParticleState } from "./IEffectParticleState";
import { effectValue } from "./effectValue";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

/** Maximum particle index stored in the call-local invariant SOA cache. */
const MAX_CACHED: number = 65_536;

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
  const burst: number = recipe.emission.burst;
  const invRate: number = 1 / recipe.emission.rate;
  const seed: number = effect.seed;
  const start: number = effect.start;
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
  const spread = ballistic?.velocitySpread;
  const windX: number = recipe.motion.wind.x;
  const windY: number = recipe.motion.wind.y + recipe.motion.rise;
  const windZ: number = recipe.motion.wind.z;
  const turbulence: number = recipe.motion.turbulence;

  // Call-local SOA typed-array cache of time-invariant per-particle spawn/initial/velocity/landing.
  let capacity: number = 0;
  let flags: Uint8Array = new Uint8Array(0);
  let spawns: Float64Array = new Float64Array(0);
  let lifetimes: Float64Array = new Float64Array(0);
  let posX: Float64Array = new Float64Array(0);
  let posY: Float64Array = new Float64Array(0);
  let posZ: Float64Array = new Float64Array(0);
  let velX: Float64Array = new Float64Array(0);
  let velY: Float64Array = new Float64Array(0);
  let velZ: Float64Array = new Float64Array(0);
  let landings: Float64Array = new Float64Array(0);

  const grow = (needed: number): void => {
    let next: number = capacity === 0 ? 64 : capacity;
    while (next <= needed) next <<= 1;
    if (next > MAX_CACHED) next = MAX_CACHED;
    const growU8 = (prev: Uint8Array): Uint8Array => {
      const out: Uint8Array = new Uint8Array(next);
      out.set(prev);
      return out;
    };
    const growF64 = (prev: Float64Array): Float64Array => {
      const out: Float64Array = new Float64Array(next);
      out.set(prev);
      return out;
    };
    flags = growU8(flags);
    spawns = growF64(spawns);
    lifetimes = growF64(lifetimes);
    posX = growF64(posX);
    posY = growF64(posY);
    posZ = growF64(posZ);
    velX = growF64(velX);
    velY = growF64(velY);
    velZ = growF64(velZ);
    landings = growF64(landings);
    capacity = next;
  };

  return (index, time) => {
    const cacheable: boolean = index >= 0 && index < MAX_CACHED;
    let spawnTime: number;
    let lifetime: number;
    let flag: number = cacheable && index < capacity ? flags[index]! : 0;
    if (flag !== 0) {
      spawnTime = spawns[index]!;
      lifetime = lifetimes[index]!;
    } else {
      const regular: number = index - burst;
      spawnTime = regular < 0 ? start : start + (regular + 1) * invRate;
      lifetime = lifetimeAt(effectValue(seed, index, 0x6c696665));
      if (cacheable) {
        if (index >= capacity) grow(index);
        spawns[index] = spawnTime;
        lifetimes[index] = lifetime;
        flags[index] = 1;
        flag = 1;
      }
    }
    const age: number = time - spawnTime;
    if (age < 0 || (age >= lifetime && !retainsStains)) return null;

    let ix: number;
    let iy: number;
    let iz: number;
    let vx: number;
    let vy: number;
    let vz: number;
    let landing: number;
    if (flag === 2) {
      ix = posX[index]!;
      iy = posY[index]!;
      iz = posZ[index]!;
      vx = velX[index]!;
      vy = velY[index]!;
      vz = velZ[index]!;
      landing = landings[index]!;
    } else {
      ix = xAt(effectValue(seed, index, 0x706f7358));
      iy = yAt(effectValue(seed, index, 0x706f7359));
      iz = zAt(effectValue(seed, index, 0x706f735a));
      const turbulenceAngle: number =
        effectValue(seed, index, 0x74757262) * Math.PI * 2;
      const turbulenceSpeed: number =
        turbulence * effectValue(seed, index, 0x73706565);
      vx = windX + AutoMovieGeometryMath.cos(turbulenceAngle) * turbulenceSpeed;
      vy = windY;
      vz = windZ + AutoMovieGeometryMath.sin(turbulenceAngle) * turbulenceSpeed;
      if (spread) {
        vx += (effectValue(seed, index, 0x76737078) * 2 - 1) * spread.x;
        vy += (effectValue(seed, index, 0x76737079) * 2 - 1) * spread.y;
        vz += (effectValue(seed, index, 0x7673707a) * 2 - 1) * spread.z;
      }
      landing =
        ballistic === undefined
          ? Infinity
          : iy < ballistic.floor
            ? 0
            : ballistic.gravity > 0
              ? (vy +
                  Math.sqrt(
                    vy ** 2 + 2 * ballistic.gravity * (iy - ballistic.floor),
                  )) /
                ballistic.gravity
              : vy < 0
                ? (ballistic.floor - iy) / vy
                : Infinity;
      if (cacheable) {
        posX[index] = ix;
        posY[index] = iy;
        posZ[index] = iz;
        velX[index] = vx;
        velY[index] = vy;
        velZ[index] = vz;
        landings[index] = landing;
        flags[index] = 2;
      }
    }
    const settled: boolean = age >= landing;
    // Retention preserves a stain formed by a live particle. An airborne
    // particle that expired before landing cannot reappear on a later seek.
    if (age >= lifetime && (landing >= lifetime || !settled)) return null;
    if (settled && !retainsStains) return null;
    return {
      age,
      lifetime,
      initial: { x: ix, y: iy, z: iz },
      velocity: { x: vx, y: vy, z: vz },
      landing,
      settled,
    };
  };
}
