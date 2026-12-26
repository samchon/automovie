import {
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometrySceneGraphOperations,
} from "@automovie/geometry";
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

/** The most particles of which one prepared stream keeps what they drew. */
const MAX_DRAWN: number = 65_536;

/** What one particle draws for its whole life. */
interface IDrawn {
  readonly size: number;
  readonly opacity: number;
  readonly turn: ReturnType<typeof turnEffectParticle>;
}

/**
 * Bind a compiled stream once and sample it at any second, in any order.
 *
 * Every live particle is either in the sample or counted as left out by the
 * budget.
 */
export function prepareEffectSample(
  effect: IAutoMovieCompiledEffect,
  onUnrepresentable?: (stop: number) => void,
): (time: number) => IAutoMovieEffectSample {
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
  const { fade } = recipe.particle.opacity;
  const fadeAt: (ageRatio: number) => number = fade
    ? AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(fade)
    : (ageRatio) => AutoMovieGeometryMath.sin(Math.PI * ageRatio);
  const finalSize: number | undefined = recipe.particle.size.end;
  const drawn: Map<number, IDrawn> = new Map();
  return sampleAt;

  /** What a particle keeps for its whole life, drawn at its first sample. */
  function drawnOf(index: number): IDrawn {
    const known: IDrawn | undefined = drawn.get(index);
    if (known !== undefined) return known;
    const own: IDrawn = {
      size: sizeAt(effectValue(effect.seed, index, 0x73697a65)),
      opacity: opacityAt(effectValue(effect.seed, index, 0x6f706163)),
      turn: turnEffectParticle(effect.seed, index, recipe.particle.turn),
    };
    if (drawn.size < MAX_DRAWN) drawn.set(index, own);
    return own;
  }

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

  function sampleAt(time: number): IAutoMovieEffectSample {
    if (!Number.isFinite(time))
      return { time: 0, active: false, intensity: 0, particles: [], omitted: 0 };
    const stepTime: number = snapFloor(Math.max(0, time), 1 / step) * step;
    if (time < effect.start || time >= effect.end)
      return { time: stepTime, active: false, intensity: 0, particles: [], omitted: 0 };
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
    let omitted: number = 0;
    const burst = recipe.emission.burst;
    const rawStop = burst + regularSpawned;
    const safeBurst: number = Number.isSafeInteger(burst) && burst >= 0 ? burst : 0;
    let stop: number = rawStop;
    let first: number = safeBurst + earliestRegular;
    if (!Number.isSafeInteger(rawStop)) {
      onUnrepresentable?.(rawStop);
      const boundedRegular: number = Number.isFinite(regularSpawned) && regularSpawned >= 0
        ? Math.min(Math.floor(regularSpawned), recipe.budget.maxParticles)
        : 0;
      stop = Math.min(Number.MAX_SAFE_INTEGER, safeBurst + boundedRegular);
      first = safeBurst;
    }
    // A regular particle emitted strictly within `lifetime.min` of `sampledTime` is guaranteed
    // alive only when lifetime.min > 0 and particles cannot vanish early on a non-retaining floor.
    const canFastOmit: boolean =
      (ballistic === undefined || retainsStains) &&
      recipe.particle.lifetime.min > 0 &&
      recipe.emission.rate > 0;
    const guaranteedAliveIndex: number = canFastOmit
      ? safeBurst +
        Math.max(
          0,
          Math.floor(
            Math.max(0, sampledTime - effect.start - recipe.particle.lifetime.min) *
              recipe.emission.rate,
          ) + 1,
        )
      : stop;
    // Visit the original stream in order. Skip the expired prefix without
    // constructing arrays proportional to the entire emission history.
    for (let index = 0; index < stop; ++index) {
      if (index >= safeBurst && index < first) index = first;
      if (index >= stop) break;
      if (
        canFastOmit &&
        particles.length >= recipe.budget.maxParticles &&
        index >= guaranteedAliveIndex &&
        index < stop - 1
      ) {
        // Count interior guaranteed-alive particles in O(1), still verifying boundary `stop - 1` via `stateAt`.
        omitted += stop - 1 - index;
        index = stop - 2;
        continue;
      }
      const state: IEffectParticleState | null = stateAt(index, sampledTime);
      if (state === null) continue;
      if (particles.length >= recipe.budget.maxParticles) {
        ++omitted;
        continue;
      }
      const { age, lifetime, initial, velocity, landing, settled }: IEffectParticleState = state;
      const ageRatio: number = Math.min(1, age / lifetime);
      const travel: number = Math.min(age, landing);
      const { size: initialSize, opacity: initialOpacity, turn }: IDrawn = drawnOf(index);
      let size: number = initialSize;
      if (finalSize !== undefined) {
        const travelRatio: number = travel / lifetime;
        size = initialSize * (1 - travelRatio) + finalSize * travelRatio;
      }
      const opacity: number =
        initialOpacity * intensity * (settled ? 1 : fadeAt(ageRatio));
      const rotation: IAutoMovieQuaternion | null = turn(state);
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
