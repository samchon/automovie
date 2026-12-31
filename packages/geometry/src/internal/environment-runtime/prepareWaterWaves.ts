import type {
  IAutoMovieErrorBase,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { rotateVector } from "../rotation/quaternion";
import { EnvironmentFault } from "./EnvironmentFault";

/**
 * Place the surface that a wave law gives in the horizontal axes of one water.
 *
 * How waves run is physics, so the caller supplies the law. Waves without a law, waves that
 * the law refuses and waves without a heading are told, and no field is given. A warning of
 * the law is told beside the field.
 */
export function prepareWaterWaves(props: {
  readonly source: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea;
  readonly frame: IAutoMovieRigidTransform;
  readonly law: prepareWaterWaves.Law | undefined;
  /** Address of the waves in the environment. */
  readonly segments: readonly string[];
  readonly tell: (fault: EnvironmentFault) => void;
}): prepareWaterWaves.IField | null {
  const { source, frame, law, segments, tell } = props;
  if (law === undefined) {
    tell(new EnvironmentFault(
      segments, "No wave law was supplied to the reader of this water, so its waves are not known.",
      undefined, "Prepare the water with a law for its waves.",
    ));
    return null;
  }
  const axis = rotateVector(frame.rotation, { x: 1, y: 0, z: 0 });
  const size: number = hypotBinary64(axis.x, axis.z);
  if (size === 0) {
    tell(new EnvironmentFault(
      segments, "The X axis of this water stands upright, so its waves have no heading.",
      undefined, "Turn the place of the water so that its X axis is not vertical.",
    ));
    return null;
  }
  const prepared = law(source);
  for (const { reason, fix } of [
    ...(prepared.success ? [] : prepared.errors),
    ...(prepared.warnings ?? []),
  ])
    tell(new EnvironmentFault(segments, reason, undefined, fix));
  if (!prepared.success) return null;

  const surface: prepareWaterWaves.ISurface = prepared.value;
  let bound: number | undefined;
  let height: ((x: number, z: number) => number) | undefined;
  let spectrum: prepareWaterWaves.ISpectrum | undefined;
  let bounds: prepareWaterWaves.IBounds | undefined;
  const spectrumOf = (): prepareWaterWaves.ISpectrum => {
    spectrum ??= surface.spectrum();
    return spectrum;
  };
  return {
    x: frame.position.x, z: frame.position.z, dx: axis.x / size, dz: axis.z / size,
    read: (x, z, second) => {
      if (height === undefined || bound !== second) {
        height = surface.height(second);
        bound = second;
      }
      return height(x, z);
    },
    error: () => spectrumOf().error,
    bounds: () => {
      bounds ??= boundWaves(spectrumOf(), source);
      return bounds;
    },
  };
}

function boundWaves(
  { waves, displaced, slope, error }: prepareWaterWaves.ISpectrum,
  source: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
): prepareWaterWaves.IBounds {
  let crest: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const { amplitude } of waves) crest = addMotionKeyFractions(crest, toMotionKeyFraction(amplitude));
  return {
    // Only stated phases can oppose each other exactly.
    modes: displaced || source.type === "sea" ? waves : cancelOpposites(waves, source.waves),
    crest, displaced, slope, error,
  };
}

function cancelOpposites(
  modes: readonly prepareWaterWaves.IMode[],
  waves: readonly IAutoMovieFluidWavesGerstner.IWave[],
): readonly prepareWaterWaves.IMode[] {
  if (modes.length < 2) return modes;
  const unmatched = new Map<string, number[]>();
  const cancelled = new Set<number>();
  for (const [i, mode] of modes.entries()) {
    const degrees: number = waves[i]!.phase ?? 0;
    const key = (angle: number): string =>
      [mode.kx, mode.kz, mode.omega, mode.amplitude, angle].join("/");
    const opposite = (turn: number): number | undefined =>
      degrees + turn - turn === degrees && degrees + turn - degrees === turn
        ? unmatched.get(key(degrees + turn))?.pop() : undefined;
    const prior: number | undefined = opposite(180) ?? opposite(-180);
    if (prior !== undefined) {
      cancelled.add(prior);
      cancelled.add(i);
    } else {
      const name: string = key(degrees);
      const bucket: number[] | undefined = unmatched.get(name);
      if (bucket) bucket.push(i);
      else unmatched.set(name, [i]);
    }
  }
  return cancelled.size ? modes.filter((_, i) => !cancelled.has(i)) : modes;
}

export namespace prepareWaterWaves {
  /** One wave, whose height is `amplitude * cos(kx * x + kz * z + phase - omega * second)`. */
  export interface IMode {
    /** Wavenumbers along the water's own X and Z, radians per metre. */
    readonly kx: number;
    readonly kz: number;
    /** Angular frequency, radians per second. */
    readonly omega: number;
    /** Phase, radians. */
    readonly phase: number;
    /** Metres above rest. */
    readonly amplitude: number;
  }

  /** The waves of a surface and what bounds its height between two places. */
  export interface ISpectrum {
    /** Whether a wave also moves the water sideways, so that the height is no plain sum of cosines. */
    readonly displaced: boolean;
    /** Upper bound of the rise per horizontal metre, or `Infinity` where none is certified. */
    readonly slope: number;
    /** Greatest error of a height that is read, metres. */
    readonly error: number;
    /** The waves in the order of their statement. */
    readonly waves: readonly IMode[];
  }

  /** The surface that a law gives for the waves of one water, in that water's own horizontal axes. */
  export interface ISurface {
    /**
     * Bind one second, and give the metres above the mean level of the waves at a place.
     *
     * Both calls may throw a `RangeError` where binary64 cannot resolve the height.
     */
    readonly height: (second: number) => (x: number, z: number) => number;
    /**
     * The waves themselves, asked at most once for each water: when a depth along a path is
     * bounded, or when adding the level of the water rounds a height.
     */
    readonly spectrum: () => ISpectrum;
  }

  /** How stated waves run. The level of the statement is left to the reader of the water. */
  export type Law = (
    waves: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  ) => IAutoMovieResult<ISurface, IAutoMovieErrorBase, unknown>;

  export interface IBounds {
    /** Waves left after stated opposites cancel. */
    readonly modes: readonly IMode[];
    /** Exact sum of the amplitudes, metres. */
    readonly crest: IMotionKeyFraction;
    readonly slope: number;
    readonly displaced: boolean;
    readonly error: number;
  }

  export interface IField {
    /** World origin and unit X axis of the water in the horizontal plane. */
    readonly x: number;
    readonly z: number;
    readonly dx: number;
    readonly dz: number;
    /** Metres above the mean level at a place in the water's own axes. */
    readonly read: (x: number, z: number, second: number) => number;
    /** Greatest error of a height that `read` gives, metres. */
    readonly error: () => number;
    /** Prepared at the first question for a depth. */
    readonly bounds: () => IBounds;
  }
}
