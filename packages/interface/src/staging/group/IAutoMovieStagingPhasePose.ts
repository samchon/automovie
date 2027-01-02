import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * Declarative phase-timed animation recipe resolved against the actual rig and support frame.
 *
 * Keeps all stride scaling, beat timing, support-frame pivot handovers, and analytic limb
 * fitting inside the general engine rather than motion declarations. A single recipe serves
 * walking, running, quadruped gaits, repeated tool dwells on moving conveyors, and sparse
 * single-beat gestures.
 */
export interface IAutoMovieStagingPhasePose {
  /** Body whose root and joint channels are authored by this phase pose. */
  readonly body: string;

  /** Local id of the starting instant in this group. */
  readonly from: string;

  /** Local id of the generated ending instant in this group. */
  readonly end: string;

  /** Local id of the cuttable child group receiving the lowered base. */
  readonly into: string;

  /** Optional stationary or moving support reference frame. Absent uses the starting ground plane. */
  readonly support?: IAutoMovieFrameReference;

  /**
   * Total authored duration in seconds across all repeated beats and optional settle.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: IAutoMovieStagingNumber;

  /** Optional total forward travel along the starting heading in metres. */
  readonly travel?: IAutoMovieStagingNumber;

  /**
   * Optional maximum automatic pelvis roll angle in degrees for smoothly distributing
   * left/right leg reach-ceiling differences across uneven footholds.
   *
   * @minimum 0
   */
  readonly pelvisRollLimitDeg?: IAutoMovieStagingNumber;

  /**
   * Optional quintic inertialization duration in seconds for smoothly decaying any
   * incoming coordinate offset into the phase pose at entry without overshoot.
   *
   * @minimum 0
   */
  readonly blendIn?: IAutoMovieStagingNumber;

  /**
   * Optional quintic inertialization duration in seconds for smoothly settling root
   * and coordinate motion to zero exit velocity at release without overshoot.
   *
   * @minimum 0
   */
  readonly blendOut?: IAutoMovieStagingNumber;

  /** Articulated chains resolved on the rig by explicit upper, bend and end link ids. */
  readonly chains?: readonly IAutoMovieStagingPhasePose.IChain[];

  /** Repeated beat schedule. */
  readonly repeat: IAutoMovieStagingPhasePose.IRepeat;

  /** Optional final settling beat emitted unsuffixed after the repeated beats. */
  readonly settle?: IAutoMovieStagingPhasePose.IBeat;
}

export namespace IAutoMovieStagingPhasePose {
  /** One articulated chain resolved by explicit link and site ids on the body's rig. */
  export interface IChain {
    /** Upper link id on the rig (also used by {@link ITarget.chain}). */
    readonly upper: string;

    /** Middle bend link id on the rig. */
    readonly bend: string;

    /** End link id on the rig. */
    readonly end: string;

    /** Bend-plane pole direction in body frame. */
    readonly pole: IAutoMovieVector3;

    /**
     * Declared site ids on the end or distal links of this chain.
     *
     * @minItems 1
     */
    readonly sites: readonly [string, ...string[]];
  }

  /** Beat repetition schedule. */
  export interface IRepeat {
    /**
     * Total number of beats (excluding optional settle).
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Optional override for beat 0 when count > 1. */
    readonly first?: IBeat;

    /**
     * Repeating cycle beats indexed by global zero-based beat index modulo cycle length.
     *
     * @minItems 1
     */
    readonly cycle: readonly [IBeat, ...IBeat[]];

    /** Optional override for the final beat (selected by index modulo last length) when count > 1. */
    readonly last?: readonly [IBeat, ...IBeat[]];
  }

  /** One phase beat apportioned by weight and optional travel advance. */
  export interface IBeat {
    /**
     * Relative duration weight of this beat.
     *
     * @exclusiveMinimum 0
     */
    readonly weight: IAutoMovieStagingNumber;

    /**
     * Relative travel advance of this beat. Absent or zero advances zero travel.
     *
     * @minimum 0
     */
    readonly advance?: IAutoMovieStagingNumber;

    /**
     * Vertical elevation change of this beat along the support +Y axis in metres
     * (positive ascends stairs or slopes, negative descends). Absent defaults to 0.
     */
    readonly elevation?: IAutoMovieStagingNumber;

    /**
     * Ordered keys within the beat, strictly increasing in phase and ending at 1.
     *
     * @minItems 1
     */
    readonly keys: readonly [IKey, ...IKey[]];
  }

  /** One authored key at a local beat phase in `(0, 1]`. */
  export interface IKey {
    /**
     * Base moment name; unsuffixed for single-beat or settle keys, suffixed with 1-based beat index otherwise.
     *
     * @minLength 1
     */
    readonly name: string;

    /**
     * Local beat phase in `(0, 1]`. Keys in a beat must strictly increase and end at 1.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly phase: IAutoMovieStagingNumber;

    /** Optional root placement intent at this key. */
    readonly root?: IRoot;

    /** Optional sparse joint or channel values at this key. */
    readonly channels?: readonly IChannel[];

    /** Optional chain site targets at this key. */
    readonly targets?: readonly ITarget[];

    /** Optional offset Aim IK targets aligning head, gaze or tool links at this key. */
    readonly aims?: readonly IAimTarget[];
  }

  /** Optional partial vector whose components may be plain numbers or staging numbers. */
  export interface IOffset {
    readonly x?: IAutoMovieStagingNumber;
    readonly y?: IAutoMovieStagingNumber;
    readonly z?: IAutoMovieStagingNumber;
  }

  /** Root progress and local offsets in the starting heading frame. */
  export interface IRoot {
    /** Progress relative to the preceding station in units of travel divided by total advance. */
    readonly progress?: IAutoMovieStagingNumber;

    /** Local offset in starting heading frame (+X left, +Y up, +Z forward), metres. */
    readonly offset?: IOffset;

    /** Yaw angle in degrees about +Y in the starting heading frame. */
    readonly yaw?: IAutoMovieStagingNumber;

    /** Pitch angle in degrees about +X in the starting heading frame. */
    readonly pitch?: IAutoMovieStagingNumber;

    /** Roll angle in degrees about +Z in the starting heading frame. */
    readonly roll?: IAutoMovieStagingNumber;
  }

  /** Sparse joint or channel value with optional beat-normalized slope. */
  export interface IChannel {
    /** Joint or channel id on the rig. */
    readonly of: string;

    /** Axis name on a multi-axis joint. */
    readonly axis?: string;

    /** Target value in coordinate units (degrees, metres, or channel units). */
    readonly value: IAutoMovieStagingNumber;

    /** Optional slope in units per beat (divided by the resolved beat duration). */
    readonly slope?: IAutoMovieStagingNumber;

    /** When true, offsets the entering coordinate value rather than replacing it absolutely. */
    readonly relative?: boolean;
  }

  /** Site target for an articulated chain at a key. */
  export interface ITarget {
    /** Upper link id matching an entry in {@link IAutoMovieStagingPhasePose.chains}. */
    readonly chain: string;

    /** Declared site id on the rig. */
    readonly site: string;

    /**
     * Contact or trajectory role of the site at this key.
     *
     * - `plant`: holds the site fixed in the support frame across the incoming interval.
     * - `swing`: arcs from the prior release to the next station with authored vertical clearance.
     * - `reach`: aims the site at an authored offset in the support or body frame.
     */
    readonly mode: "plant" | "swing" | "reach";

    /** Station progress along travel in units of travel divided by total advance. */
    readonly progress?: IAutoMovieStagingNumber;

    /** Local offset in support or starting heading frame, metres. */
    readonly offset?: IOffset;

    /** Vertical swing clearance above the station line, metres. */
    readonly lift?: IAutoMovieStagingNumber;

    /**
     * Optional explicit foothold surface elevation along the support +Y axis in metres
     * relative to the starting ground level (overrides beat-interpolated elevation).
     */
    readonly elevation?: IAutoMovieStagingNumber;

    /** Pitch relative to the support plane in degrees. */
    readonly pitch?: IAutoMovieStagingNumber;

    /** Roll relative to the support plane in degrees. */
    readonly roll?: IAutoMovieStagingNumber;

    /** Yaw relative to the starting heading in degrees. */
    readonly yaw?: IAutoMovieStagingNumber;
  }

  /** Offset Aim IK target aligning a link's local ray toward a support-frame point. */
  export interface IAimTarget {
    /** Link id on the rig whose joint rotates to aim the ray. */
    readonly link: string;

    /** Target point in the support frame (or starting heading frame when support is absent), metres. */
    readonly target: IOffset;

    /** Aim axis in link-local coordinates. Absent defaults to `{ x: 0, y: 0, z: 1 }`. */
    readonly forward?: IAutoMovieVector3;

    /** Up axis in link-local coordinates aligned toward `pole`. Absent defaults to `{ x: 0, y: 1, z: 0 }`. */
    readonly up?: IAutoMovieVector3;

    /** Reference up / pole direction in the support frame. Absent defaults to `{ x: 0, y: 1, z: 0 }`. */
    readonly pole?: IAutoMovieVector3;

    /** Optional local ray origin offset on the link in metres. Absent defaults to zero. */
    readonly offset?: IOffset;

    /** Optional roll twist around the aim ray in degrees. Absent defaults to 0. */
    readonly twist?: IAutoMovieStagingNumber;

    /**
     * Optional blend weight in `[0, 1]`. Absent defaults to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly weight?: IAutoMovieStagingNumber;
  }

  /** Expanded key emitted into a lowered base after schedule expansion. */
  export interface ILoweredKey {
    /** Emitted moment name. */
    readonly name: string;

    /** Moment reference at which this key occurs. */
    readonly at: IAutoMovieInstantReference;

    /** Resolved beat duration in seconds for converting beat-normalized slopes. */
    readonly beatDuration: IAutoMovieStagingNumber;

    /** Cumulative station distance in metres at this beat's start. */
    readonly stationStart: IAutoMovieStagingNumber;

    /** Distance scale in metres per unit advance (`travel / totalAdvance`, or 0 without travel). */
    readonly advanceUnit: IAutoMovieStagingNumber;

    /** Cumulative vertical elevation in metres along support +Y at this beat's start. */
    readonly elevationStart?: IAutoMovieStagingNumber;

    /** Vertical elevation change in metres along support +Y across this beat. */
    readonly elevationDelta?: IAutoMovieStagingNumber;

    /** Authored root intent. */
    readonly root?: IRoot;

    /** Authored sparse channels. */
    readonly channels?: readonly IChannel[];

    /** Authored chain targets. */
    readonly targets?: readonly ITarget[];

    /** Authored offset Aim IK targets. */
    readonly aims?: readonly IAimTarget[];
  }

  /** Lowered phase-pose recipe attached to the generated base statement for Kinematics fitting. */
  export interface ILowered {
    /** Optional stationary or moving support reference frame. */
    readonly support?: IAutoMovieFrameReference;

    /** Optional maximum automatic pelvis roll angle in degrees across uneven footholds. */
    readonly pelvisRollLimitDeg?: IAutoMovieStagingNumber;

    /** Optional quintic inertialization duration in seconds on entry. */
    readonly blendIn?: IAutoMovieStagingNumber;

    /** Optional quintic inertialization duration in seconds on release. */
    readonly blendOut?: IAutoMovieStagingNumber;

    /** Articulated chains to fit against the resolved rig. */
    readonly chains: readonly IChain[];

    /** Expanded keys in chronological order matching the base's moments after `begin`. */
    readonly keys: readonly ILoweredKey[];

    /** Whether any key writes root motion. */
    readonly writesRoot: boolean;
  }
}
