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
   * Authoritative event-contract id, or the `IAutoMovieFootfall` id of a
   * footstep the shot's performance recorded.
   */
  event: string;

  /**
   * Procedural sound family selected by the event contract; `contact` for a
   * footstep.
   */
  kind: IAutoMovieShotEventContract["kind"];

  /**
   * The sound the event declares for itself. Omitted for a footstep and for an
   * event that declares none, which then has the sound of its `kind`. Its
   * `strike` is in `contact`.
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
   * node, the member count for a formation or an instance set, summed over
   * every subject the event names.
   *
   * This is what makes a mass sound like a mass. A group used to contribute
   * exactly one emitter no matter how many stood in it, so three people and a
   * hundred thousand were acoustically identical.
   */
  memberCount: number;

  /**
   * Square root of the modeled source variance in metres about emitter.
   * Formations and instance sets use a uniform-box approximation from compiled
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
   * The planner sets it on every `contact` event and omits it on other kinds. A
   * plan stored before this field existed omits it on contacts too, and the
   * mixer then plays one `"soft"` participant of 0.3 m struck at 1 m/s.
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
     * own size. A contract event has one per subject in authored order. A
     * footstep has the foot, then the surface under it.
     */
    participants: IContactParticipant[];

    /**
     * Closing speed in metres per second at the event time: the largest speed
     * of one participant relative to another, or a lone participant's own
     * speed.
     *
     * A participant's velocity is the one the shot recorded where it recorded
     * one: the striking body's `velocity` on the nearest of the shot's
     * interaction events inside the contract window that names it (a launch
     * landing, a grab or a release). Otherwise it is the backward difference
     * over the millisecond before the event of the subject's sampled
     * translation or formation motion. When no participant has a recorded or
     * sampled velocity, 1 m/s, with a warning. A footstep's speed is the foot's touchdown speed
     * against the still surface.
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
    /**
     * Event subject id: a scene node, formation or instance set. In a footstep,
     * the performing node for the foot, and the surface id for the surface, or
     * `ground` when no declared surface lies under the foot.
     */
    subject: string;

    /**
     * The subject model's `acoustic` material, or `"soft"` when the model omits it
     * or is not among the compiled models. In a footstep, the performer model's
     * `footwear` for the foot and the surface's `acoustic` material for the
     * surface, each `"soft"` when omitted.
     */
    material: AutoMovieAcousticMaterial;

    /**
     * Largest edge in metres of the model's rest-pose box, times the largest
     * absolute scale component a scene node has at the event; 0.3 m when the
     * model is absent or has no vertex, with a warning. Rigid materials ring at a pitch
     * inversely proportional to it. Both footstep participants are 0.3 m: a
     * shoe is about that long, and a floor rings only over the patch a foot
     * excites, never as one body of its whole footprint.
     *
     * @todo Waits for the engine to publish one stream of contacts for all
     * bodies, with the patch of each. The size of a footstep is then the
     * size of that patch, and 0.3 m goes.
     */
    sizeMeters: number;
  }
}
