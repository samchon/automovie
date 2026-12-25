import type {
  IAutoMovieProductionSoundPlan,
  IAutoMovieSoundPropagationProfile,
} from "@automovie/interface";

/**
 * Supply the existing propagation inputs without rendering a predicted answer.
 *
 * Consumers run actual propagation and PCM mixing; the returned functions only
 * construct their existing mutable arrangements or observe resulting PCM.
 *
 * Authored speed=100 m/s, gain coefficient=0.01, loss=1 dB/m and the
 * frame/sample clocks support independent arithmetic in the units. The
 * nonzero-frame search and adjacent-sample sum are observation carriers with no
 * perceptual or full spectral guarantee.
 *
 * Optional propagation and caller edits preserve zero-distance, carried/trimmed
 * arrival, spectral twins, profile snapshots, short dialogue and
 * malformed-input cases.
 *
 * Each call returns fresh mutable inputs and closures for portable units, with
 * no retained cache, filesystem access, audio device, decoder or new host.
 */
export function createSoundPropagationTestInputs(): ISoundPropagationTestInputs {
  const digest: string =
    "sha256:0000000000000000000000000000000000000000000000000000000000000000";

  function profile(): IAutoMovieSoundPropagationProfile {
    return {
      id: "declared-air",
      speedOfSoundMetersPerSecond: 100,
      distanceGain: { kind: "softened-inverse-square-v1", coefficient: 0.01 },
      spectral: {
        kind: "broadband-high-frequency-v1",
        absorptionDbPerMeter: 1,
      },
      segmentBoundary: "carry-across-cut",
      assumptions: ["caller supplied the effective path length"],
    };
  }

  function eventPlan(
    propagation?: IAutoMovieProductionSoundPlan["events"][number]["propagation"],
  ): IAutoMovieProductionSoundPlan {
    return {
      version: 1,
      inputFingerprint: digest,
      fps: 10,
      totalFrames: 7,
      sampleRate: 48_000,
      channels: 2,
      events: [
        {
          id: "0:shot:hit",
          shot: "shot",
          event: "hit",
          kind: "contact",
          contact: {
            participants: [
              { subject: "block", material: "wood", edges: [0.3, 0.1, 0.05] },
            ],
            impactSpeed: 1,
          },
          frame: 2,
          timeSeconds: 0.2,
          emitter: { x: 4, y: 0, z: 0 },
          listener: { x: 0, y: 0, z: 0 },
          distanceMeters: 4,
          memberCount: 1,
          spreadRadiusMeters: 0,
          densityGain: 1,
          pan: 0,
          attenuation: 1,
          ...(propagation === undefined ? {} : { propagation }),
          seed: 1,
        },
      ],
      cues: [],
      dialogue: [],
    };
  }

  function firstAudibleFrame(pcm: Float32Array): number {
    const sample: number = pcm.findIndex(
      (value: number): boolean => value !== 0,
    );
    return sample < 0 ? -1 : Math.floor(sample / 2);
  }

  function adjacentEnergy(pcm: Float32Array): number {
    let total: number = 0;
    for (let index: number = 2; index < pcm.length; index += 2)
      total += Math.abs(pcm[index]! - pcm[index - 2]!);
    return total;
  }

  return {
    profile,
    eventPlan,
    firstAudibleFrame,
    adjacentEnergy,
  };
}

/** Existing propagation inputs borrowed by portable sound units. */
interface ISoundPropagationTestInputs {
  /** Fresh direct-path profile with authored speed, gain and segment choices. */
  profile: () => IAutoMovieSoundPropagationProfile;

  /** Existing 10 fps plan with one contact event at frame two. */
  eventPlan: (
    propagation?: IAutoMovieProductionSoundPlan["events"][number]["propagation"],
  ) => IAutoMovieProductionSoundPlan;

  /**
   * First stereo sample frame with a nonzero sample, or -1; no perceptual
   * hearing threshold is modeled.
   */
  firstAudibleFrame: (pcm: Float32Array) => number;

  /**
   * Sum of adjacent left-channel sample differences, a comparison proxy rather
   * than a spectral analysis.
   */
  adjacentEnergy: (pcm: Float32Array) => number;
}
