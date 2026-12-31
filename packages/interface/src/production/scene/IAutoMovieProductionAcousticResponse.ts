import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";

/** Bounded room-path result consumed by the production mix. */
export type IAutoMovieProductionAcousticResponse = IAutoMovieResult<
  IAutoMovieProductionAcousticResponse.IAvailable,
  IAutoMovieConstraintError,
  IAutoMovieProductionAcousticResponse.IUnavailable
>;

/** Response and room-path status retained when no response could be derived. */
export namespace IAutoMovieProductionAcousticResponse {
  /** The acoustic relation between the source and listener. */
  export type Path = "outdoor" | "same-room" | "different-room";

  /** A bounded room-path response the mix can consume. */
  export interface IAvailable {
    /** The bounded response can be consumed. */
    type: "available";
    /** Outdoor direct path, room response or cross-room transmission. */
    path: Path;
    /** Selected production acoustic profile id. */
    profile: string;
    /** Digest of geometry, materials, openings, emitter and listener input. */
    inputRevision: string;
    /** Same-room reverberation time in seconds, otherwise null. */
    reverberationTimeSeconds: number | null;
    /** Same-room direct-to-diffuse energy ratio, otherwise null. */
    directToDiffuseRatio: number | null;
    /** Different-room linear transmission gain, otherwise null. */
    transmissionGain: number | null;
    /**
     * Optional per-band linear transmission gains by rising centre frequency
     * (#8846). When absent, `transmissionGain` applies uniformly to every band.
     *
     * @minItems 1
     */
    transmissionBands?: readonly ITransmissionBand[];
    /**
     * Size of the listener's room, which sets the time between two reflections.
     * Omitted: the size at which surfaces that absorb a fifth of the sound give
     * `reverberationTimeSeconds`.
     */
    room?: IRoom;
    /**
     * Reverberation time of each of several bands, by rising frequency, such as
     * the octave bands of a room measurement. The diffuse energy of a band
     * follows its time: a band that sounds twice as long as
     * `reverberationTimeSeconds` holds twice the energy that
     * `directToDiffuseRatio` gives. Omitted: one time for all frequencies.
     *
     * @minItems 1
     */
    bands?: readonly IBand[];
  }

  /** The size of a room of any shape. */
  export interface IRoom {
    /**
     * Volume of the air in cubic metres.
     *
     * @exclusiveMinimum 0
     */
    volumeCubicMeters: number;
    /**
     * Area of all surfaces around that air in square metres.
     *
     * @exclusiveMinimum 0
     */
    surfaceSquareMeters: number;
    /**
     * Speed of sound in metres per second. Omitted: 343, that of air at 20 °C.
     *
     * @exclusiveMinimum 0
     */
    speedOfSoundMetersPerSecond?: number;
  }

  /** How long one band sounds on. */
  export interface IBand {
    /**
     * Centre frequency in hertz, above the centre before it.
     *
     * @exclusiveMinimum 0
     */
    hz: number;
    /**
     * Time in seconds until the level has fallen by 60 dB.
     *
     * @exclusiveMinimum 0
     */
    reverberationTimeSeconds: number;
  }

  /** Linear amplitude transmission gain in one frequency band (#8846). */
  export interface ITransmissionBand {
    /**
     * Centre frequency in hertz, strictly rising across bands.
     *
     * @exclusiveMinimum 0
     */
    readonly hz: number;
    /**
     * Linear amplitude transmission gain in `[0, 1]`.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly gain: number;
  }

  /** No response was consumed. */
  export interface IUnavailable {
    /** Whether the attempted response was unsupported or was not evaluated. */
    type: "unsupported" | "not-run";
    /** The room path when both endpoints could be bound. */
    path: Path | null;
  }
}
