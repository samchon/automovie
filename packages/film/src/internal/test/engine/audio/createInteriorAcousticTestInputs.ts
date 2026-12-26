import type {
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/** Supply room responses and one stereo frame without predicting any PCM samples. */
export function createInteriorAcousticTestInputs(): IInteriorAcousticTestInputs {
  const digest: string =
    "sha256:1111111111111111111111111111111111111111111111111111111111111111";

  function response(
    path: IAutoMovieProductionAcousticResponse.Path,
    reverberationTimeSeconds: number | null,
    directToDiffuseRatio: number | null,
    transmissionGain: number | null,
  ): IAutoMovieProductionAcousticResponse {
    return {
      success: true,
      warnings: [],
      value: {
        type: "available",
        inputRevision: digest,
        profile: "sabine",
        path,
        reverberationTimeSeconds,
        directToDiffuseRatio,
        transmissionGain,
      },
    };
  }

  function soundPlan(
    acousticResponse?: IAutoMovieProductionAcousticResponse,
  ): IAutoMovieProductionSoundPlan {
    return {
      version: 1,
      inputFingerprint: digest,
      fps: 48_000,
      totalFrames: 1,
      sampleRate: 48_000,
      channels: 2,
      events: [
        {
          id: "event",
          shot: "shot",
          event: "hit",
          kind: "contact",
          contact: {
            participants: [{ subject: "floor", material: "stone", edges: null }],
            impactSpeed: 1,
          },
          frame: 0,
          timeSeconds: 0,
          emitter: { x: 0, y: 0, z: 0 },
          listener: { x: 1, y: 0, z: 0 },
          distanceMeters: 1,
          memberCount: 1,
          spreadRadiusMeters: 0,
          densityGain: 1,
          pan: 0,
          attenuation: 1,
          ...(acousticResponse === undefined ? {} : { acousticResponse }),
          seed: 1,
        },
      ],
      cues: [],
      dialogue: [],
    };
  }

  return { response, soundPlan };
}

interface IInteriorAcousticTestInputs {
  /** Declared facts for the PCM consumer. A ratio of one gives equal energies. */
  response: (
    path: IAutoMovieProductionAcousticResponse.Path,
    reverberationTimeSeconds: number | null,
    directToDiffuseRatio: number | null,
    transmissionGain: number | null,
  ) => IAutoMovieProductionAcousticResponse;

  /** One native sample frame carrying the optionally supplied room response. */
  soundPlan: (
    acousticResponse?: IAutoMovieProductionAcousticResponse,
  ) => IAutoMovieProductionSoundPlan;
}
