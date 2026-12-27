import {
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectRecipe,
} from "@automovie/interface";

import type { IEffectParticleBlock } from "./IEffectParticleBlock";
import type { IEffectParticleState } from "./IEffectParticleState";
import { effectParticleBlock } from "./effectParticleBlock";
import { effectValue } from "./effectValue";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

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

  const blocks: Map<number, IEffectParticleBlock> = new Map();
  return (index, time) => {
    const block: IEffectParticleBlock | undefined = effectParticleBlock(
      blocks,
      index,
    );
    const slot: number = block === undefined ? 0 : index - block.first;
    let spawnTime: number;
    let lifetime: number;
    const flag: number = block?.flags[slot] ?? 0;
    if (block !== undefined && flag !== 0) {
      spawnTime = block.spawns[slot]!;
      lifetime = block.lifetimes[slot]!;
    } else {
      const regular: number = index - burst;
      spawnTime = regular < 0 ? start : start + (regular + 1) * invRate;
      lifetime = lifetimeAt(effectValue(seed, index, 0x6c696665));
      if (block !== undefined) {
        block.spawns[slot] = spawnTime;
        block.lifetimes[slot] = lifetime;
        block.flags[slot] = 1;
      }
    }
    // The emission clock already admitted this index. Its reciprocal product
    // can round just beyond the birth tick, where its age is still zero.
    const age: number = Math.max(0, time - spawnTime);
    if (age >= lifetime && !retainsStains) return null;

    let ix: number;
    let iy: number;
    let iz: number;
    let vx: number;
    let vy: number;
    let vz: number;
    let landing: number;
    if (block !== undefined && flag === 2) {
      ix = block.posX[slot]!;
      iy = block.posY[slot]!;
      iz = block.posZ[slot]!;
      vx = block.velX[slot]!;
      vy = block.velY[slot]!;
      vz = block.velZ[slot]!;
      landing = block.landings[slot]!;
    } else {
      ix = xAt(effectValue(seed, index, 0x706f7358));
      iy = yAt(effectValue(seed, index, 0x706f7359));
      iz = zAt(effectValue(seed, index, 0x706f735a));
      if (turbulence !== 0) {
        const turbulenceAngle: number =
          effectValue(seed, index, 0x74757262) * Math.PI * 2;
        const turbulenceSpeed: number =
          turbulence * effectValue(seed, index, 0x73706565);
        vx = windX + AutoMovieGeometryMath.cos(turbulenceAngle) * turbulenceSpeed;
        vz = windZ + AutoMovieGeometryMath.sin(turbulenceAngle) * turbulenceSpeed;
      } else {
        vx = windX + 0;
        vz = windZ + 0;
      }
      vy = windY;
      if (spread) {
        vx += (effectValue(seed, index, 0x76737078) * 2 - 1) * spread.x;
        vy += (effectValue(seed, index, 0x76737079) * 2 - 1) * spread.y;
        vz += (effectValue(seed, index, 0x7673707a) * 2 - 1) * spread.z;
      }
      landing = ballistic === undefined
        ? Infinity
        : landingTime(iy, vy, ballistic.floor, ballistic.gravity);
      if (block !== undefined) {
        block.posX[slot] = ix;
        block.posY[slot] = iy;
        block.posZ[slot] = iz;
        block.velX[slot] = vx;
        block.velY[slot] = vy;
        block.velZ[slot] = vz;
        block.landings[slot] = landing;
        block.flags[slot] = 2;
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

/** Descending root of h + vt - gt²/2, using the conjugate for downward motion. */
function landingTime(
  y: number,
  speed: number,
  floor: number,
  gravity: number,
): number {
  if (y < floor) return 0;
  let height: number = y - floor;
  // Scale the coefficients together if the height difference overflows.
  if (height === Infinity) {
    height = y / 2 - floor / 2;
    speed /= 2;
    gravity /= 2;
  }
  if (gravity === 0) return speed < 0 ? height / -speed : Infinity;
  if (height === 0 && speed <= 0) return 0;
  const square: number = speed * speed + 2 * (gravity * height);
  // Scale by a speed when the squared speed overflows or underflows.
  if (square === Infinity || square === 0) {
    const fall: number = Math.sqrt(gravity) * Math.sqrt(height);
    const scale: number = Math.max(Math.abs(speed), fall);
    const vertical: number = speed / scale;
    const drop: number = fall / scale;
    const root: number = Math.sqrt(vertical * vertical + 2 * drop * drop);
    return speed < 0
      ? (height / scale) / ((root - vertical) / 2)
      : (scale / gravity) * (vertical + root);
  }
  const root: number = Math.sqrt(square);
  return speed < 0 ? height / ((root - speed) / 2) : (speed + root) / gravity;
}
