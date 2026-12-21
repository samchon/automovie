import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieEffectSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { effectValue } from "./effectValue";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

export function prepareEffectSample(
  effect: IAutoMovieCompiledEffect,
): (time: number, cameraDistance?: number) => IAutoMovieEffectSample {
  const recipe: IAutoMovieEffectRecipe = effect.recipe;
  const step: number = effect.fixedStepDuration;
  const cueSpan: number = Math.max(step, effect.end - effect.start);
  const intensityChange: number = effect.intensity.to - effect.intensity.from;
  const maximumLifetime: number = recipe.particle.lifetime.max;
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
  const sizeAt: (u: number) => number = prepareLerp(
    recipe.particle.size.min,
    recipe.particle.size.max,
  );
  const opacityAt: (u: number) => number = prepareLerp(
    recipe.particle.opacity.min,
    recipe.particle.opacity.max,
  );
  const finalSize: number | undefined = recipe.particle.size.end;
  return sampleAt;

  function snapFloor(value: number, scale: number): number {
    const product: number = value * scale;
    const nearest: number = Math.round(product);
    if (
      nearest > 0 &&
      Math.abs(nearest - product) <= Number.EPSILON * Math.max(1, nearest)
    )
      return nearest;
    return Math.floor(product);
  }

  function sampleAt(
    time: number,
    cameraDistance: number = 0,
  ): IAutoMovieEffectSample {
    const stepTime: number = snapFloor(Math.max(0, time), 1 / step) * step;
    if (time < effect.start || time >= effect.end)
      return { time: stepTime, active: false, intensity: 0, particles: [] };
    const sampledTime: number = Math.max(
      effect.start,
      stepTime < effect.end ? stepTime : time,
    );
    const cueProgress: number = (sampledTime - effect.start) / cueSpan;
    const intensity: number = effect.intensity.from +
      intensityChange * cueProgress;
    const emissionElapsed: number = Math.min(
      sampledTime - effect.start,
      recipe.emission.duration,
    );
    const regularSpawned: number = snapFloor(
      emissionElapsed,
      recipe.emission.rate,
    );
    const earliestRegular: number =
      retainsStains
        ? 0
        : Math.max(
            0,
            Math.floor(
              Math.max(0, sampledTime - effect.start - maximumLifetime) *
                recipe.emission.rate,
            ),
          );
    const particles: IAutoMovieEffectParticle[] = [];
    const burst = recipe.emission.burst;
    const stop = burst + regularSpawned;
    if (!Number.isSafeInteger(stop)) throw new RangeError("Unrepresentable particle ordinal.");
    // Visit the original stream in order. Skip the expired prefix without
    // constructing arrays proportional to the entire emission history.
    const stride = cameraDistance > recipe.budget.lodDistance ? 4 : 1;
    const first = Math.ceil((burst + earliestRegular) / stride) * stride;
    for (let index = 0; index < stop; index += stride) {
      if (index >= burst && index < first) index = first;
      if (index >= stop) break;
      const regular: number = index - recipe.emission.burst;
      const spawnTime: number =
        regular < 0
          ? effect.start
          : effect.start + (regular + 1) / recipe.emission.rate;
      const age: number = sampledTime - spawnTime;
      const lifetime: number = lifetimeAt(
        effectValue(effect.seed, index, 0x6c696665),
      );
      if (age < 0 || (age >= lifetime && !retainsStains)) continue;
      const ageRatio: number = Math.min(1, age / lifetime);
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
      if (age >= lifetime && landing >= lifetime) continue;
      if (age >= lifetime && !settled) continue;
      if (settled && !retainsStains) continue;
      const travel: number = Math.min(age, landing);
      const initialSize: number = sizeAt(
        effectValue(effect.seed, index, 0x73697a65),
      );
      let size: number = initialSize;
      if (finalSize !== undefined) {
        const travelRatio: number = travel / lifetime;
        size = initialSize * (1 - travelRatio) + finalSize * travelRatio;
      }
      const opacity: number =
        opacityAt(effectValue(effect.seed, index, 0x6f706163)) *
        intensity *
        (settled || recipe.particle.opacity.envelope === "constant"
          ? 1
          : Math.sin(Math.PI * ageRatio));
      particles.push({
        index,
        position: {
          x: initial.x + velocity.x * travel,
          y: settled
            ? ballistic!.floor
            : initial.y +
              velocity.y * travel -
              0.5 * (ballistic?.gravity ?? 0) * travel ** 2,
          z: initial.z + velocity.z * travel,
        },
        size: size * (settled ? (ballistic?.stainSizeMultiplier ?? 1) : 1),
        opacity,
        ageRatio,
        ...(settled ? { normal: { x: 0, y: 1, z: 0 } } : {}),
      });
      if (particles.length === recipe.budget.maxParticles) break;
    }
    return { time: sampledTime, active: true, intensity, particles };
  }
}
