import type {
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { adjacentFloat64, expBinary64, hypotBinary64 } from "../binary64/binary64Operations";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  toMotionKeyFraction as exact,
} from "../exact-polynomials/motionKeyFraction";
import { rotateVector } from "../rotation/quaternion";
import { drawSpectralWaves } from "../spectral-field/drawSpectralWaves";
import { readWaterWaveHeight } from "./readWaterWaveHeight";

const GRAVITY = 9.80665;
const TURN = 2 * Math.PI;

/** Prepare a static water query in the horizontal axes of its occurrence. */
export function prepareWaterWaves(
  source: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  frame: IAutoMovieRigidTransform,
): prepareWaterWaves.IField | null {
  const axis = rotateVector(frame.rotation, { x: 1, y: 0, z: 0 });
  const size = hypotBinary64(axis.x, axis.z);
  if (!size || !Number.isFinite(source.level)) return null;
  const modes: prepareWaterWaves.IMode[] = [];
  let crest = MOTION_KEY_ZERO;
  let steepness = MOTION_KEY_ZERO;
  let gradient = 0;
  let contraction = 0;
  const up = (n: number): number => n === 0 ? 0 :
    n < Number.MAX_VALUE ? adjacentFloat64(n, true) : Infinity;
  // The norm has less than three ulps of error.
  const norm = (x: number, z: number): number => up(up(up(hypotBinary64(x, z))));
  const waves = source.type === "sea" ? windBand(source) : source.waves;
  if (!waves.length) return null;
  for (const wave of waves) {
    const { direction, length, amplitude, steepness: s, phase = 0 } = wave;
    const k = TURN / length;
    const scale = Math.max(Math.abs(direction.x), Math.abs(direction.z));
    if (!(k > 0 && scale > 0 && amplitude > 0 && s >= 0 && s < 1) ||
        !Number.isFinite(k + amplitude) || !Number.isFinite(phase)) return null;
    const x = direction.x / scale;
    const z = direction.z / scale;
    const divisor = hypotBinary64(x, z);
    const dx = x / divisor;
    const dz = z / divisor;
    const kx = k * dx;
    const kz = k * dz;
    const sx = (s / k) * dx;
    const sz = (s / k) * dz;
    if (s && !sx && !sz) return null;
    crest = add(crest, exact(amplitude));
    steepness = add(steepness, exact(s));
    const magnitude = norm(kx, kz);
    gradient = up(gradient + up(magnitude * amplitude));
    contraction = up(contraction + up(magnitude * norm(sx, sz)));
    modes.push({
      kx, kz, sx, sz, amplitude, omega: Math.sqrt(GRAVITY) * Math.sqrt(k),
      phase: ((phase % 360) * Math.PI) / 180,
    });
  }
  if (compare(steepness, MOTION_KEY_ONE) >= 0 || !Number.isFinite(gradient)) return null;
  const margin = contraction < 1 ? adjacentFloat64(1 - contraction, false) : 0;
  const slope = margin > 0 ? up(gradient / margin) : Infinity;
  const displaced = steepness.numerator !== 0n;
  return {
    modes: displaced ? modes : cancelOpposites(modes, waves),
    crest, displaced, slope,
    x: frame.position.x, z: frame.position.z, dx: axis.x / size, dz: axis.z / size,
    read: readWaterWaveHeight(modes, displaced, slope, margin),
  };
}

// Physics uses the same spatial draw and direction-weighted Phillips band.
// Round the stored wavelength and degree phase before packing the modes.
function windBand(sea: IAutoMovieFluidWavesSea): IAutoMovieFluidWavesGerstner.IWave[] {
  const speed = hypotBinary64(sea.wind.x, sea.wind.z);
  const inverseScale = GRAVITY / speed / speed;
  const highest = TURN / sea.shortest;
  const lowest = inverseScale / Math.sqrt(746);
  if (!(lowest > 0 && highest > lowest && Number.isFinite(highest / lowest)) ||
      !Number.isSafeInteger(sea.count) || sea.count < 1 || sea.count > 0xffffffff ||
      !(sea.choppiness >= 0 && sea.choppiness <= 1)) return [];
  const dx = sea.wind.x / speed;
  const dz = sea.wind.z / speed;
  const modes: IAutoMovieFluidWavesGerstner.IWave[] = [];
  let total = 0;
  for (const mode of drawSpectralWaves({
    lowest, highest, count: sea.count, seed: sea.seed, spread: 90,
    direction: { x: dx, y: 0, z: dz },
    density: (k) => {
      const ratio = inverseScale / k;
      return 0.00405 * expBinary64(-(ratio * ratio)) / k / k / k;
    },
  }, true)) {
    const k = hypotBinary64(mode.vector.x, mode.vector.z);
    const alignment = Math.abs(dx * (mode.vector.x / k) + dz * (mode.vector.z / k));
    const amplitude = mode.amplitude * Math.SQRT2 * alignment;
    if (amplitude === 0) continue;
    total += amplitude * k;
    modes.push({
      direction: mode.vector, length: TURN / k, amplitude, steepness: amplitude * k,
      phase: mode.phase * 180 / Math.PI,
    });
  }
  if (!Number.isFinite(total)) return [];
  const factor = Math.min(sea.choppiness, 0.5 / total);
  for (const mode of modes) mode.steepness *= factor;
  return modes;
}

function cancelOpposites(
  modes: prepareWaterWaves.IMode[],
  waves: readonly IAutoMovieFluidWavesGerstner.IWave[],
): prepareWaterWaves.IMode[] {
  if (modes.length < 2) return modes;
  const unmatched = new Map<string, number[]>();
  const cancelled = new Set<number>();
  for (const [i, mode] of modes.entries()) {
    const degrees = waves[i]!.phase ?? 0;
    const key = (angle: number) => [mode.kx, mode.kz, mode.omega, mode.amplitude, angle].join("/");
    const opposite = (turn: number) => degrees + turn - turn === degrees && degrees + turn - degrees === turn
      ? unmatched.get(key(degrees + turn))?.pop() : undefined;
    const prior = opposite(180) ?? opposite(-180);
    if (prior !== undefined) {
      cancelled.add(prior);
      cancelled.add(i);
    } else {
      const name = key(degrees);
      const bucket = unmatched.get(name);
      if (bucket) bucket.push(i);
      else unmatched.set(name, [i]);
    }
  }
  return cancelled.size ? modes.filter((_, i) => !cancelled.has(i)) : modes;
}

export namespace prepareWaterWaves {
  export interface IMode {
    readonly kx: number;
    readonly kz: number;
    readonly sx: number;
    readonly sz: number;
    readonly omega: number;
    readonly phase: number;
    readonly amplitude: number;
  }

  export interface IField {
    readonly modes: readonly IMode[];
    readonly crest: IMotionKeyFraction;
    readonly slope: number;
    readonly displaced: boolean;
    readonly x: number;
    readonly z: number;
    readonly dx: number;
    readonly dz: number;
    readonly read: (x: number, z: number, second: number, base: number) => number;
  }
}
