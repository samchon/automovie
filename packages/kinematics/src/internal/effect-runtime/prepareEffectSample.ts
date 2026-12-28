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
import { AutoMoviePhysicsBallistic } from "@automovie/physics";

import type { IEffectParticleState } from "./IEffectParticleState";
import { effectValueFromDomain } from "./effectValueFromDomain";
import { prepareEffectDomain } from "./prepareEffectDomain";
import { prepareEffectLiveCount } from "./prepareEffectLiveCount";
import { prepareEffectParticleState } from "./prepareEffectParticleState";
import { turnEffectParticle } from "./turnEffectParticle";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

const NO_TURN: ReturnType<typeof turnEffectParticle> = () => null;

/**
 * Bind a compiled stream once and sample it at any second, in any order.
 *
 * Every live particle is either in the sample or counted as left out by the
 * budget.
 */
export function prepareEffectSample(
  effect: IAutoMovieCompiledEffect,
  onUnrepresentable?: (stop: number) => void,
): IEffectSampler {
  const recipe: IAutoMovieEffectRecipe = effect.recipe;
  const step: number = effect.fixedStepDuration;
  const cueSpan: number = effect.end - effect.start;
  const { burst, rate, duration } = recipe.emission;
  const maximumRegular: number = snapFloor(duration, rate);
  const invRate: number = 1 / rate;
  const minimumLifetime: number = recipe.particle.lifetime.min;
  const intensityChange: number = effect.intensity.to - effect.intensity.from;
  const maximumLifetime: number = recipe.particle.lifetime.max;
  const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
    recipe.motion.ballistic;
  const retainsStains: boolean = ballistic?.retainStains === true;
  const windY: number = recipe.motion.wind.y + recipe.motion.rise;
  const spreadY: number = Math.abs(ballistic?.velocitySpread?.y ?? 0);
  const landingRange = ballistic?.retainStains === true && ballistic.gravity >= 0
    ? AutoMoviePhysicsBallistic.landingRange(
        effect.bounds.min.y,
        effect.bounds.max.y,
        windY - spreadY,
        windY + spreadY,
        ballistic.floor,
        ballistic.gravity,
      )
    : undefined;
  // Every particle lands strictly before its shortest lifetime, so every spawned particle lives forever.
  const alwaysPersists: boolean =
    landingRange !== undefined && minimumLifetime > 0 && landingRange.max < minimumLifetime;
  // No particle can land strictly before its longest lifetime, so no retained stain can ever form.
  const effectivelyRetainsStains: boolean =
    retainsStains && (landingRange === undefined || landingRange.min < maximumLifetime);
  const state = prepareEffectParticleState(effect);
  let countLive: ReturnType<typeof prepareEffectLiveCount> | undefined;
  const minSize: number = recipe.particle.size.min;
  const maxSize: number = recipe.particle.size.max;
  const constantSize: boolean = minSize === maxSize;
  const sizeAt: (u: number) => number = prepareLerp(minSize, maxSize);
  const minOpacity: number = recipe.particle.opacity.min;
  const maxOpacity: number = recipe.particle.opacity.max;
  const constantOpacity: boolean = minOpacity === maxOpacity;
  const opacityAt: (u: number) => number = prepareLerp(minOpacity, maxOpacity);
  const sizeDomain: number = prepareEffectDomain(effect.seed, 0x73697a65);
  const opacityDomain: number = prepareEffectDomain(effect.seed, 0x6f706163);
  const noTurn: boolean = recipe.particle.turn === undefined && !retainsStains;
  const sharedDrawn: IDrawn | null =
    constantSize && constantOpacity && noTurn
      ? { size: minSize, opacity: minOpacity, turn: NO_TURN }
      : null;
  const { fade } = recipe.particle.opacity;
  const fadeAt: (ageRatio: number) => number = fade
    ? AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(fade)
    : (ageRatio) => AutoMovieGeometryMath.sin(Math.PI * ageRatio);
  const finalSize: number | undefined = recipe.particle.size.end;
  const drawn: Map<number, IDrawn> = new Map();
  return Object.assign(sampleAt, {
    capacity: Math.min(recipe.budget.maxParticles, burst + maximumRegular),
  });

  /** What a particle keeps for its whole life, drawn at its first sample. */
  function drawnOf(index: number): IDrawn {
    if (sharedDrawn !== null) return sharedDrawn;
    const known: IDrawn | undefined = drawn.get(index);
    if (known !== undefined) return known;
    const own: IDrawn = {
      size: constantSize ? minSize : sizeAt(effectValueFromDomain(sizeDomain, index)),
      opacity: constantOpacity ? minOpacity : opacityAt(effectValueFromDomain(opacityDomain, index)),
      turn: noTurn ? NO_TURN : turnEffectParticle(effect.seed, index, recipe.particle.turn),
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
    const elapsed: number = sampledTime - effect.start;
    let regularSpawned: number = Math.min(
      maximumRegular,
      snapFloor(elapsed, rate),
    );
    // Subtracting a shifted cue start can lose the low bits of an exact tick.
    if (
      regularSpawned < maximumRegular &&
      effect.start + (regularSpawned +
      1) / rate <= sampledTime
    )
      ++regularSpawned;
    const expired: number = effectivelyRetainsStains
      ? 0
      : Math.min(
          regularSpawned,
          Math.floor(Math.max(0, elapsed - maximumLifetime) * rate),
        );
    function regularAge(ordinal: number): number {
      return sampledTime - (effect.start + ordinal * invRate);
    }
    const particles: IAutoMovieEffectParticle[] = [];
    let omitted: number = 0;
    const rawStop = burst + regularSpawned;
    const safeBurst: number = Number.isSafeInteger(burst) && burst >= 0
      ? burst
      : 0;
    let stop: number = rawStop;
    // Skip only a prefix whose last birth is old enough under the same clock as stateAt.
    let first: number = safeBurst;
    if (expired > 0 && regularAge(expired) >= maximumLifetime) first += expired;
    else if (expired > 1 && regularAge(expired - 1) >= maximumLifetime)
      first += expired - 1;
    if (!Number.isSafeInteger(rawStop)) {
      onUnrepresentable?.(rawStop);
      // Emission time times rate can overflow before the count can be rounded.
      const boundedRegular: number = regularSpawned !== Infinity && regularSpawned >= 0
        ? Math.min(Math.floor(regularSpawned), recipe.budget.maxParticles)
        : 0;
      stop = Math.min(Number.MAX_SAFE_INTEGER, safeBurst + boundedRegular);
      first = safeBurst;
    }
    // Birth times never decrease. If the oldest remaining particle is younger
    // than every lifetime, only a non-retaining floor could remove any of them.
    const canCount: boolean = ballistic === undefined || retainsStains;
    const skipBurst: boolean =
      !effectivelyRetainsStains && elapsed >= maximumLifetime;
    let hasFade: boolean = false;
    let lastAgeRatio: number = 0;
    let lastFade: number = 0;
    for (let index = skipBurst ? first : 0; index < stop; ++index) {
      if (index >= safeBurst && index < first) index = first;
      if (index >= stop) break;
      if (particles.length >= recipe.budget.maxParticles) {
        if (alwaysPersists) {
          omitted += stop - index;
          break;
        }
        if (canCount && minimumLifetime > 0) {
          if (sampledTime - state.birth(index) < minimumLifetime) {
            omitted += stop - index;
            break;
          }
          // A younger suffix cannot have expired. Its first index also
          // bounds the end times that need to be prepared on this seek.
          let low: number = index + 1;
          let high: number = stop;
          while (low < high) {
            const middle: number = low + Math.floor((high - low) / 2);
            if (sampledTime - state.birth(middle) < minimumLifetime) high = middle;
            else low = middle + 1;
          }
          omitted += stop - low;
          stop = low;
        }
        if (index < stop) {
          countLive ??= prepareEffectLiveCount(state, MAX_DRAWN);
          omitted += countLive(index, stop, sampledTime);
        }
        break;
      }
      const particle: IEffectParticleState | null = state.read(index, sampledTime);
      if (particle === null) continue;
      const { age, lifetime, initial, velocity, landing, settled }: IEffectParticleState = particle;
      // A retained stain keeps the size, attitude and age of its live landing.
      const travel: number = Math.min(age, landing);
      const ageRatio: number = travel / lifetime;
      const { size: initialSize, opacity: initialOpacity, turn }: IDrawn = drawnOf(
        index,
      );
      let size: number = initialSize;
      if (finalSize !== undefined)
        size = initialSize * (1 - ageRatio) + finalSize * ageRatio;
      let fadeFactor: number = 1;
      if (!settled) {
        if (hasFade && Object.is(ageRatio, lastAgeRatio)) fadeFactor = lastFade;
        else {
          hasFade = true;
          lastAgeRatio = ageRatio;
          lastFade = fadeAt(ageRatio);
          fadeFactor = lastFade;
        }
      }
      const opacity: number = initialOpacity * intensity * fadeFactor;
      const rotation: IAutoMovieQuaternion | null = turn(particle);
      particles.push({
        index,
        ...AutoMoviePhysicsBallistic.step(initial, velocity, travel, ballistic?.gravity ?? 0, settled ? ballistic?.floor : undefined),
        size: size * (settled ? (ballistic?.stainSizeMultiplier ?? 1) : 1),
        opacity,
        ageRatio,
        ...(rotation === null ? {} : { rotation }),
      });
    }
    return { time: sampledTime, active: true, intensity, particles, omitted };
  }
}

interface IEffectSampler {
  (time: number): IAutoMovieEffectSample;
  readonly capacity: number;
}

/** The most particles of which one prepared stream keeps what they drew. */
const MAX_DRAWN: number = 65_536;

/** What one particle draws for its whole life. */
interface IDrawn {
  readonly size: number;
  readonly opacity: number;
  readonly turn: ReturnType<typeof turnEffectParticle>;
}
