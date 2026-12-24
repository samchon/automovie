import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieAcousticMaterial } from "../../material/AutoMovieAcousticMaterial";
import type { IAutoMovieProductionAcousticResponse } from "../scene/IAutoMovieProductionAcousticResponse";
import type { IAutoMovieShotEventContract } from "../shot/IAutoMovieShotEventContract";
import type { IAutoMovieEventSound } from "./IAutoMovieEventSound";

/** One semantic event lowered from the compiled film edit into audible space. */
export interface IAutoMovieProductionSoundEvent {
  /** Stable occurrence id, including the owning film segment. */
  id: string;

  /** Compiled shot that owns the event. */
  shot: string;

  /**
   * Id of the event contract, or of a touch of the staging that no shot declares,
   * such as a step.
   */
  event: string;

  /** What kind of event the contract declares; `contact` for an undeclared touch. */
  kind: IAutoMovieShotEventContract["kind"];

  /**
   * The sound the event declares for itself. Omitted, a `contact` sounds from its
   * materials and any other event is silent. Its `strike` is in `contact`.
   */
  sound?: IAutoMovieEventSound;

  /** Exact film-global event frame. */
  frame: number;

  /** Exact frame-derived film time. */
  timeSeconds: number;

  /** Sampled world-space source point. */
  emitter: IAutoMovieVector3;

  /** Sampled world-space camera point. */
  listener: IAutoMovieVector3;

  /**
   * Rotation of that camera in the world, by which the echoes of a room come
   * from their sides. Omitted, as in a plan stored before this field existed:
   * the echoes surround the listener.
   */
  listenerRotation?: IAutoMovieQuaternion;

  /** Euclidean distance in meters from the listener to `emitter`. */
  distanceMeters: number;

  /**
   * How many individual sources the event's subjects contain: one for a scene
   * node, the member count for a population, summed over
   * every subject the event names.
   *
   * This is what makes a mass sound like a mass. A group used to contribute
   * exactly one emitter no matter how many stood in it, so three people and a
   * hundred thousand were acoustically identical.
   */
  memberCount: number;

  /**
   * Square root of the modeled source variance in metres about emitter.
   * Populations use a uniform-box approximation from compiled
   * position bounds, rather than measuring every member.
   *
   * Zero for a single node. A crowd has a radius, and a source with a radius is
   * not a point: it cannot be all in one place in the stereo field, and the
   * listener is not the same distance from all of it.
   */
  spreadRadiusMeters: number;

  /**
   * Level factor for `memberCount` mutually uncorrelated sources,
   * `sqrt(memberCount)`.
   *
   * The model assumes equal-level uncorrelated sources, whose powers add:
   * `p_total^2 = N * p_single^2`, giving amplitude gain `sqrt(N)` and a
   * `10*log10(N)` dB increase. It does not measure actual source correlation;
   * coherent sources would require a different law.
   */
  densityGain: number;

  /**
   * Camera-relative stereo position from -1 (left) through 1 (right), narrowed
   * by the source's own angular width: `local.x / hypot(distanceMeters,
   * spreadRadiusMeters)`.
   *
   * Modeled spread reduces the centroid's pan magnitude. As spread becomes
   * small relative to distance, this formula approaches the point-source
   * result; it does not measure each member's stereo contribution.
   *
   * @minimum -1
   */
  pan: number;

  /**
   * Where the source lies around the listener, in the camera's frame: x to the
   * right, y up and z behind. It is the vector to the centre of the source over
   * `hypot(distanceMeters, spreadRadiusMeters)`, so its length, from zero to
   * one, is the share of the source that lies there, and the rest surrounds
   * the listener. It has priority over `pan`, which is its x.
   *
   * Omitted, as in a plan stored before this field existed: a point in front of
   * the listener with that x.
   */
  direction?: IAutoMovieVector3;

  /**
   * Distance-derived dry gain from zero through one, taken at the
   * root-mean-square source/listener distance `hypot(distanceMeters,
   * spreadRadiusMeters)` rather than at the centroid alone.
   *
   * The law is the event's `sound.referenceMeters`, or 1 m, over that distance.
   * Population variance comes from uniform-box approximations of compiled
   * position bounds, so this calculation does not measure individual member
   * distances or their combined physical attenuation.
   */
  attenuation: number;

  /**
   * Direct-path propagation result when the production selected a profile.
   * Omitted on the dry path.
   */
  propagation?: IAutoMovieProductionSoundEvent.IPropagation;

  /**
   * Consumer-supplied room-path result. The planner does not derive it, and the
   * mixer uses the dry event when it is absent; acousticProfile alone does not
   * establish a response or enforce a complete response population.
   */
  acousticResponse?: IAutoMovieProductionAcousticResponse;

  /**
   * What struck what, and how hard, for a `contact` event: the quantities the
   * mixer synthesizes its modal foley from.
   *
   * Omitted for other kinds and for what slides, which has its own `sound`. A
   * contact without it, or without a participant, is silent unless it has a
   * source.
   */
  contact?: IAutoMovieProductionSoundEvent.IContact;

  /** Stable unsigned 32-bit procedural seed. */
  seed: number;
}

/** Named shapes of `IAutoMovieProductionSoundEvent`. */
export namespace IAutoMovieProductionSoundEvent {
  /** The `propagation` of `IAutoMovieProductionSoundEvent`. */
  export interface IPropagation {
    /** Selected production propagation profile id. */
    profile: string;

    /** Film frame nearest to `arrivalTimeSeconds`, which addresses the edit. */
    arrivalFrame: number;

    /**
     * Exact film time at which the sound reaches the listener: the time of the
     * emission plus distance over speed. The mix starts here.
     */
    arrivalTimeSeconds: number;

    /** Distance gain derived by the declared law. */
    distanceGain: number;

    /**
     * Linear gain at 8 kHz, with lower tones losing less, under the law
     * `broadband-high-frequency-v1`, or null under every other.
     */
    highFrequencyGain: number | null;

    /**
     * Linear gain of each band under the law `octave-bands-v1`, by rising
     * frequency. Omitted under every other law.
     */
    bandGains?: IPropagationBandGain[];

    /** Applied shot-boundary decision. */
    boundary: "inside-segment" | "carried-across-cut" | "trimmed-at-segment";
  }

  /** What the medium leaves of one band over the whole path. */
  export interface IPropagationBandGain {
    /** Centre frequency in hertz. */
    hz: number;

    /** Linear gain, from zero to one. */
    gain: number;
  }

  /** The `contact` of `IAutoMovieProductionSoundEvent`. */
  export interface IContact {
    /**
     * The bodies in contact; each rings with its own material's modes at its
     * own size. A contract event has them in the authored order of its subjects.
     * A body of which nothing tells the sound is left out, with a warning.
     */
    participants: IContactParticipant[];

    /**
     * Closing speed in metres per second just before the touch: the speed that an
     * impact of the staging states, otherwise the difference of the velocities
     * that the matter of both sides has at the place of the touch, whether it is a
     * link or a point of a loose part.
     *
     * Mixed amplitude is proportional to it, with 1 m/s as unit level, unless
     * `strike` is present.
     */
    impactSpeed: number;

    /**
     * The impulse and the time of the contact, as the event declares them in
     * `sound.strike`. Omitted, as in a plan stored before this field existed: a
     * strike of one sample at the level of `impactSpeed`.
     */
    strike?: IAutoMovieEventSound.IStrike;
  }

  /** One `participants` entry of `IAutoMovieProductionSoundEvent.IContact`. */
  export interface IContactParticipant {
    /** Event subject id, or the id of a body of the staging. */
    subject: string;

    /**
     * The `acoustic` of the material of the solid or loose part that is touched,
     * otherwise that of the subject's model.
     */
    material: AutoMovieAcousticMaterial;

    /**
     * Edges in metres, longest first, of the box around the subject's model at
     * rest, or around the touched solid where no model has a shape. A rigid
     * material rings by bending along the two longer ones with the thickness of
     * the shortest.
     *
     * Null for ground, which does not ring, so that only the noise of the touch
     * is heard, and for a body without a shape whose material needs no size.
     */
    edges: readonly [number, number, number] | null;
  }
}
