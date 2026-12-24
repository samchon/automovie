import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieEffectSample,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IEffectParticleState } from "./IEffectParticleState";
import { effectValue } from "./effectValue";
import { prepareEffectParticleState } from "./prepareEffectParticleState";
import { turnEffectParticle } from "./turnEffectParticle";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

/**
 * Bind a compiled stream once and sample it at any second, in any order.
 *
 * Every live particle is either in the sample or counted under the limit that
 * left it out, so the two together do not depend on the camera.
 */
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
  const stateAt: ReturnType<typeof prepareEffectParticleState> =
    prepareEffectParticleState(effect);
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
      return { time: stepTime, active: false, intensity: 0, particles: [], omitted: { distance: 0, budget: 0 } };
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
    const omitted: IAutoMovieEffectSample.IOmitted = { distance: 0, budget: 0 };
    const burst = recipe.emission.burst;
    const stop = burst + regularSpawned;
    if (!Number.isSafeInteger(stop))
      throw new RangeError("Unrepresentable particle ordinal.");
    // Visit the original stream in order. Skip the expired prefix without
    // constructing arrays proportional to the entire emission history.
    const stride = cameraDistance > recipe.budget.lodDistance
      ? (recipe.budget.lodStride ?? LOD_STRIDE)
      : 1;
    const first = burst + earliestRegular;
    for (let index = 0; index < stop; ++index) {
      if (index >= burst && index < first) index = first;
      if (index >= stop) break;
      const state: IEffectParticleState | null = stateAt(index, sampledTime);
      if (state === null) continue;
      if (index % stride !== 0) {
        ++omitted.distance;
        continue;
      }
      if (particles.length >= recipe.budget.maxParticles) {
        ++omitted.budget;
        continue;
      }
      const { age, lifetime, initial, velocity, landing, settled }: IEffectParticleState = state;
      const ageRatio: number = Math.min(1, age / lifetime);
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
      const rotation: IAutoMovieQuaternion | null = turnEffectParticle(
        effect.seed,
        index,
        recipe.particle.turn,
        state,
      );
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
        velocity: settled ? { x: 0, y: 0, z: 0 } : {
          x: velocity.x,
          y: velocity.y - (ballistic?.gravity ?? 0) * travel,
          z: velocity.z,
        },
        ...(rotation === null ? {} : { rotation }),
      });
    }
    return { time: sampledTime, active: true, intensity, particles, omitted };
  }
}

/** Beyond the distance of its recipe a stream keeps one spawn in so many, unless the recipe states it. */
const LOD_STRIDE: number = 4;
