import type {
  IAutoMovieFootfall,
  IAutoMovieInteractionEvent,
} from "../cinematics";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerReader,
  IAutoMovieCompilerSelection,
} from "../compiler";
import type { IAutoMovieEnvironmentCollisionShape } from "../environment";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerVerdict,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "../errors";
import type {
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentStretchFit,
} from "../garment";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "../geometry";
import type {
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanPose,
  IAutoMovieHumanPoseProjection,
} from "../human";
import type { IAutoMovieCompiledModel, IAutoMovieMesh } from "../model";
import type { IAutoMovieProjectileState } from "../physics";
import type { IAutoMovieResolvedBones } from "../pose/IAutoMovieResolvedBones";
import type { IAutoMovieWorldBounds } from "../production";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieBodyMeasure } from "../skeleton/IAutoMovieBodyMeasure";
import type { IAutoMovieSoftBodySurface } from "../soft";
import type { IAutoMovieMotionBeat } from "./IAutoMovieMotionBeat";
import type { IAutoMovieMotionPerformance } from "./IAutoMovieMotionPerformance";
import type { IAutoMovieMotionPlacement } from "./IAutoMovieMotionPlacement";
import type { IAutoMoviePerformanceCloth } from "./IAutoMoviePerformanceCloth";
import type { IAutoMoviePerformanceDisplaySite } from "./IAutoMoviePerformanceDisplaySite";
import type { IAutoMoviePerformanceJoint } from "./IAutoMoviePerformanceJoint";
import type { IAutoMoviePerformancePart } from "./IAutoMoviePerformancePart";
import type { IAutoMoviePerformanceSite } from "./IAutoMoviePerformanceSite";
import type { IAutoMoviePerformanceWater } from "./IAutoMoviePerformanceWater";
import type { IAutoMovieMotionOccurrence } from "./command/IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionHumanBase } from "./human/authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanDefault } from "./human/authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanVariation } from "./human/authoring/IAutoMovieMotionHumanVariation";
import type { AutoMovieHumanLimb } from "./human/body/AutoMovieHumanLimb";
import type { IAutoMovieMotionHumanPerformance } from "./human/performance/IAutoMovieMotionHumanPerformance";
import type { IAutoMovieMotionHumanPerformanceAim } from "./human/performance/IAutoMovieMotionHumanPerformanceAim";
import type { IAutoMovieMotionHumanPreparedContact } from "./human/performance/IAutoMovieMotionHumanPreparedContact";
import type { IAutoMovieMotionHumanPropFracture } from "./human/templates/interaction/IAutoMovieMotionHumanPropFracture";
import type { IAutoMovieMotionHumanTether } from "./human/templates/interaction/IAutoMovieMotionHumanTether";
import type { IAutoMovieMotionInterval } from "./schedule/IAutoMovieMotionInterval";
import type { IAutoMovieMotionPose } from "./schedule/IAutoMovieMotionPose";
import type { IAutoMovieMotionSample } from "./schedule/IAutoMovieMotionSample";
import type { IAutoMovieMotionTarget } from "./target/IAutoMovieMotionTarget";

/**
 * Prepared performance on the film clock.
 *
 * Reads include both endpoints for posing. Refuse nonfinite times, requests beyond the interval and limits on
 * an absent side. The closing pose never emits a terminal event.
 * Every sample owns its writable buffers and survives later binds or edits.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMoviePerformanceReader extends IAutoMovieCompilerReader<
  IAutoMoviePerformanceReader.IInstant,
  IAutoMovieResult<IAutoMoviePerformanceReader.ISample, IAutoMovieCompilerFinding, null>
> {
  readonly interval: IAutoMovieMotionInterval;
  /** Occurrences in authored order, including each declared overlay. */
  readonly actions: readonly IAutoMoviePerformanceReader.IAction[];
  /** Half-open events in film time, preserving effect order at ties. */
  readonly events: readonly IAutoMoviePerformanceReader.IEvent[];
  /** Score cues, including unreferenced ones, and cues delivered to entities. */
  readonly cues: readonly IAutoMoviePerformanceReader.ICue[];
  /** Prop custody used for exact reconstruction between recording samples. */
  readonly custody: readonly IAutoMoviePerformanceReader.ICustody[];
  /** All contact windows, including brief grips missed by a frame grid. */
  readonly contacts: readonly IAutoMoviePerformanceReader.IContact[];
  /** Swing-to-stance contacts only. An initial planted foot emits no touchdown. */
  readonly footfalls: readonly IAutoMoviePerformanceReader.IFootfall[];
  /** Launch, strike, impact and reaction facts on the film clock. */
  readonly interactions: readonly IAutoMoviePerformanceReader.IInteraction[];
  /** Completed windows in declaration order. A refused window contributes no receipt. */
  readonly simulations: readonly IAutoMoviePerformanceReader.ISimulation[];

  /**
   * Read the prop's local-to-world frame through custody, handover and flight.
   * Select an oriented site instead of the root by its name. A point and
   * normal alone cannot establish roll. Refuse a missing frame, an unknown
   * prop or an instant outside the retained performance.
   */
  prop(
    id: string,
    instant: IAutoMoviePerformanceReader.IInstant,
    site?: string,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;

  /**
   * Read the prop's world root and model-local joint values at the same
   * instant as `prop`. Key travels by the driven link, preserving complete
   * turns. Moving sites and clearance use the same placed articulation.
   * Refuse unresolved drives instead of returning a rest pose.
   */
  propPose(
    id: string,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<IAutoMovieMotionPose, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;

  /** Read a declared tether between its moving endpoints, in world metres. */
  tether(
    prop: string,
    id: string,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<IAutoMovieMotionHumanTether.ISpan, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;

  /** Resolve upper-body support and custody at this instant. */
  bearing(
    performer: string,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<IAutoMovieMotionHumanPerformance.IRhythmBearing, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;

  /** Read the world point and unit normal using the performer's retained pose. */
  aim(
    performer: string,
    target: IAutoMovieMotionTarget,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<IAutoMovieMotionHumanPerformanceAim.IResult, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;

  /** Return null before the named impact, for an absent hit or for an intact prop. */
  fracture(
    request: IAutoMoviePerformanceReader.IFracture,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<
    readonly IAutoMovieMotionHumanPropFracture.IPlaced<IAutoMovieCompiledModel>[] | null,
    IAutoMovieCompilerFinding,
    null
  >;

  /**
   * Read a followed cloth prop's recorded surface on the displayed clock.
   *
   * The subject identifies the prop. Its binding identifies the wearer.
   * Drawing and export share the same solved history. Refuse an absent record.
   */
  garment(
    request: Pick<IAutoMovieGarmentHistory, "subject" | "item" | "cut" | "material">,
  ): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieCompilerFinding, null>;

  /** Packed world xyz metres in particle order. Refuse an absent domain. */
  soft(
    prop: string,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<readonly number[], IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;
  /** World metres in cyclic material order from the rim marker. Refuse a missing rim. */
  softRim(
    prop: string,
    rim: string,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<readonly IAutoMovieVector3[], IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;
  /**
   * World force on the hand in newtons.
   *
   * Refuse an unknown subject or missing domain. A free hand or a domain
   * without compliance gives a successful zero force.
   */
  softLoad(
    prop: string,
    performer: string,
    side: "left" | "right",
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null>;
}

export namespace IAutoMoviePerformanceReader {
  /** A reader selects its retained source, including one-shot declarations. */
  export type ISource =
    | string
    | IAutoMovieCompilerSelection<"performance">
    | IAutoMovieMotionPerformance
    | IAutoMoviePerformanceReader;

  /** The completed policy and its local clock, without the solver cache. */
  export interface ISimulation {
    readonly window: IRetained<IAutoMovieMotionPerformance.ISimulationWindow>;
    /** Local seconds from the requested start to the completed end. */
    readonly duration: number;
  }

  export interface IAction {
    readonly performer: string;
    readonly action: string;
    readonly program: string;
    readonly occurrence: IAutoMovieMotionOccurrence;
    /** Null outside a mutual act. */
    readonly role: string | null;
    /** Id of the underlying action, null on the base track. */
    readonly overlay: string | null;
    /** Entry and played interval in film seconds. */
    readonly entry: number;
    /** Displayed support at entry. Null for a track without a human base. */
    readonly entryBase: IAutoMovieMotionHumanBase.Kind | null;
    /** Support at the actual exit, including an interrupted exit. */
    readonly exitBase: IAutoMovieMotionHumanBase.Kind | null;
    readonly interval: IAutoMovieMotionInterval;
    /** Film second, null if no decisive event was declared. */
    readonly decisive: number | null;
    /** Compare the original timing request with the realized interval. */
    readonly requested: IAutoMovieMotionPerformance.IAction["duration"];
    /** Defaults actually consumed by this occurrence, including cited overrides. */
    readonly defaults: readonly IRetained<IAutoMovieMotionHumanDefault.IUse>[];
    /** Resolved variations in use order, empty for an invariant occurrence. */
    readonly variations: readonly IRetained<IAutoMovieMotionHumanVariation.IUse>[];
    /** Named anchors, including internal pins without an emitted event. */
    readonly instants: readonly IAutoMoviePerformanceReader.IAnchor[];
    readonly events: readonly IAutoMoviePerformanceReader.IEvent[];
  }

  /** Omission requests the value at the instant. Rates at a kink are null. */
  export interface IInstant {
    readonly filmSecond: number;
    readonly side?: AutoMovieCompilerSide;
  }

  /** Select the playback window and the observations to retain. */
  export interface IRequest {
    /**
     * Select the performers returned by each sample. Omit for all. An empty
     * list still permits prop reads and retains the grips and flights needed
     * to reconstruct them, including a carrier outside the selected cast.
     */
    readonly performers?: readonly string[];
    /**
     * Restrict reads to these film seconds. Omit for the full performance.
     * Preserve the original clock and any earlier causes of the opening
     * state. A custody interval can start before this window.
     */
    readonly interval?: IAutoMovieMotionInterval;
    /** Omit or supply an empty list for pose-only output. */
    readonly display?: readonly string[];
    /** Omit or supply an empty list to skip site and rigid part projections. */
    readonly frames?: readonly IAutoMoviePerformanceReader.IFrameRequest[];
    /**
     * Retain selected body dimensions for later proportional frame reads.
     * Combine repeated requests with the dimensions needed by placed actions.
     * Refuse missing subjects or unavailable measurements. Omit to request
     * only the dimensions required by the performance itself.
     */
    readonly measures?: readonly {
      readonly subject: string;
      readonly names: readonly (keyof IAutoMovieBodyMeasure)[];
    }[];
    /**
     * Performers whose reachable humanoid keypoint joints should be included.
     *
     * Retain local and world bone rotations in canonical slots. Append
     * available joint frames after explicit requests in performer and
     * skeleton order, skipping repeats. Missing optional bones are omitted.
     * An absent performer refuses the request.
     */
    readonly keypoints?: readonly string[];
    /** Select polygon bone placements separately from keypoints and skin. */
    readonly polygon?: readonly string[];
    /** Select physical shapes independently of visible surfaces. */
    readonly shapes?: readonly string[];
    /**
     * Retain complete segment masses and local centres for these performers.
     * Required for centre of mass and balance observations. Selecting shapes
     * or keypoints alone does not request mass. No drive evidence is needed.
     */
    readonly mass?: readonly string[];
  }

  export type IFrameRequest =
    | IAutoMoviePerformancePart
    | IAutoMoviePerformanceJoint
    | IAutoMoviePerformanceSite
    | IAutoMoviePerformanceDisplaySite;

  /** Requested local frame to world, with translation in metres. */
  export type IFrame = IAutoMoviePerformanceReader.IFrameRequest & Readonly<Record<"world", IAutoMovieTransform>>;

  export interface ISample {
    readonly filmSecond: number;
    readonly performers: readonly IAutoMoviePerformanceReader.ISubject[];
    /** Shapes active at this instant or requested limit, in world frames. */
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
    /** Active free flights with world positions and velocities. */
    readonly flights: readonly IAutoMoviePerformanceReader.IFlight[];
    /** Grip-relative displacements at this instant, indexed into the reader's contacts. */
    readonly inHand: readonly IAutoMoviePerformanceReader.IGrip[];
    /** Active material pairs in group and contact declaration order. */
    readonly groupContacts: readonly IAutoMoviePerformanceReader.IGroupContact[];
    /** Water and textile surfaces in display request order, including their own simulation clocks. */
    readonly effects: readonly IAutoMoviePerformanceReader.IEffect[];
  }

  export type IEffect = IAutoMoviePerformanceWater | IAutoMoviePerformanceCloth;

  /** World-space evidence for one synchronized touch at this instant. */
  export interface IGroupContact {
    /** Zero-based group index in the performance. */
    readonly group: number;
    /** Zero-based pair index within the group. */
    readonly contact: number;
    readonly a: IAutoMoviePerformanceReader.IMaterialPoint;
    readonly b: IAutoMoviePerformanceReader.IMaterialPoint;
    /** Distance between material points in metres, independent of penetration. */
    readonly gap: number;
  }

  /** One side of a group contact in world coordinates. */
  export interface IMaterialPoint {
    /** Material point in metres. */
    readonly point: Readonly<IAutoMovieVector3>;
    /** Outward unit normal. */
    readonly normal: Readonly<IAutoMovieVector3>;
  }

  export interface ISubject {
    readonly id: string;
    /** Null for a new instance. An existing placement replaces its rest draw. */
    readonly placement: IAutoMovieMotionPlacement | null;
    /** Requested part, site and joint transformations in request order. */
    readonly frames: readonly IAutoMoviePerformanceReader.IFrame[];
    /** Model-local bones for a keypoint request. The joint frames above include world placement. */
    readonly bones: IAutoMovieResolvedBones | null;
    /**
     * World placements in polygonBind order, null unless requested.
     *
     * The Human basis is +X forward, +Y up and +Z left. Apply only the
     * basis conversion at the parent. Spawn and pose root are included.
     */
    readonly polygon: readonly IAutoMovieHumanBonePlacement[] | null;
    /** Local to world, in metres. */
    readonly root: IAutoMovieRigidTransform;
    /** Null for rigid objects without an articulated pose. */
    readonly motion: IAutoMovieMotionSample | null;
    /** Full clinical coordinates and anatomical transforms without drawing the skin. */
    readonly clinical: IAutoMoviePerformanceReader.IClinical | null;
    /** Null at a discontinuity with no unique rate. */
    readonly velocity: IAutoMovieVector3 | null;
    /** World radians per film second. Null at an unresolved two-sided limit. */
    readonly angularVelocity: IAutoMovieVector3 | null;
    /** Complete corrected meshes in model metres. Empty if display was omitted. */
    readonly surfaces: readonly IAutoMovieMesh[];
    /** Same order as surfaces. Empty for pose-only sampling. */
    readonly bindings: readonly IAutoMoviePerformanceReader.ISurface[];
    /** Coordinates and rates in the declared joint unit per film second. */
    readonly travel: readonly IAutoMoviePerformanceReader.ITravel[];
    /** Final forward-kinematic observations of the selected goals. */
    readonly limbs: readonly IAutoMoviePerformanceReader.ILimb[];
    /** Displayed textile layers from inside to outside. */
    readonly layers: readonly IAutoMovieSoftBodySurface[];
    /** Same posed surfaces as the visible layers. Null without a coverage request. */
    readonly coverage: IAutoMovieGarmentStretchFit.IReport | null;
  }

  export interface ISurface {
    readonly mesh: string;
    readonly part: readonly string[];
    /** Changes when rest geometry, weights, correction targets or rig change. */
    readonly bind: string;
    /** Source row and physical identity for each displayed vertex, including seams. */
    readonly rows: readonly number[];
    readonly physicalVertices: readonly number[];
  }

  export interface ITravel {
    readonly joint: string;
    readonly channel: string;
    readonly unit: "m" | "deg";
    readonly value: number;
    readonly rate: number | null;
    readonly driven: boolean;
  }

  /** Separate end-joint, orientation and material-point errors after all layers. */
  export interface ILimb {
    readonly limb: AutoMovieHumanLimb;
    readonly action: string;
    /** `exact` at a contact, `along` on the way to or from one, `toward` as far as it reaches. */
    readonly reach: "exact" | "along" | "toward";
    readonly branch: number;
    /** Degrees about the line from the root joint to the effector. */
    readonly swivel: number;
    /** Distal rotation about the forearm or lower leg, in degrees. */
    readonly twist: number | null;
    readonly requested: IAutoMovieRigidTransform;
    readonly actual: IAutoMovieRigidTransform;
    readonly positionErrorMetres: number;
    readonly orientationErrorDegrees: number | null;
    readonly contacts: readonly IAutoMoviePerformanceReader.IGoalContact[];
    readonly limits: readonly IAutoMoviePerformanceReader.ILimit[];
  }

  /** Use the struck prop's own model and a budget through its center of mass. */
  export interface IFracture {
    readonly subject: string;
    readonly hit: string;
    readonly budget: IAutoMovieMotionHumanPropFracture.IRequestBudget;
  }

  /** World-space touchdown before shot trimming or retiming. */
  export interface IFootfall extends IRetained<Omit<IAutoMovieFootfall, "node" | "time">> {
    readonly performer: string;
    readonly filmSecond: number;
  }

  /** The compiler samples the displayed grip and its displacement together. */
  export interface IContact
    extends IRetained<Omit<IAutoMovieMotionHumanPreparedContact, "inHand" | "start" | "end">> {
    /** Opening in film seconds after clipping to the action. */
    readonly start: number;
    /** Closing in film seconds after clipping to the action. */
    readonly end: number;
    readonly performer: string;
    readonly action: string;
    readonly counterpart: string | null;
  }

  export interface IInteraction extends Readonly<Omit<IAutoMovieInteractionEvent,
    "time" | "point" | "velocity" | "normal" | "impulse" | "exit"
  >> {
    readonly filmSecond: number;
    readonly occurrence: IAutoMovieMotionOccurrence | null;
    /** Null means unobserved. A recorded zero vector means stationary. */
    readonly velocity: Readonly<IAutoMovieVector3> | null;
    readonly exit: Readonly<IAutoMovieVector3> | null;
    readonly point: Readonly<IAutoMovieVector3> | null;
    readonly normal: Readonly<IAutoMovieVector3> | null;
    readonly impulse: Readonly<IAutoMovieVector3> | null;
    /** World force in newtons when measured, distinct from the impulse. */
    readonly force: Readonly<IAutoMovieVector3> | null;
  }

  /**
   * A cue sent by an action uses the receiving entity id as its track and the
   * cue name as its event. For each track and event, authored occurrences keep
   * their indices. Generated occurrences follow in film order, breaking ties
   * by source occurrence and then part order.
   */
  export interface ICue extends Pick<
    IAutoMovieMotionBeat,
    "track" | "event" | "index"
  > {
    readonly filmSecond: number;
  }

  export interface IEvent {
    readonly performer: string;
    readonly anchor: string;
    readonly occurrence: IAutoMovieMotionOccurrence;
    readonly name: string;
    readonly filmSecond: number;
  }

  export interface ICustody {
    readonly interval: IAutoMovieMotionInterval;
    readonly prop: string;
    readonly carrier: string;
    /** Carrier socket, such as gripLeft or gripRight for a holding hand. */
    readonly site: string;
    /** Humanoid bone carrying the socket, null for other carriers. */
    readonly bone: AutoMovieHumanoidBone | null;
    /** True when the prop moves relative to the socket during this interval. */
    readonly moving: boolean;
    /** Prop to carrier site in metres. */
    readonly frame: {
      readonly [Key in keyof IAutoMovieRigidTransform]: Readonly<IAutoMovieRigidTransform[Key]>;
    };
  }

  /** A projection includes ancestor tracks and all interpolation support. */
  export interface IWindow {
    readonly performance: IAutoMoviePerformanceReader.ISource;
    readonly performer: string;
    readonly interval: IAutoMovieMotionInterval;
    /** Omit for all joints. Empty requests the root alone. */
    readonly joints?: readonly string[];
  }

  /** Absence of a bound forbids inferring a proof from sampled poses. */
  export interface IBound {
    readonly interval: IAutoMovieMotionInterval;
    /** World metres enclosing every point of the selected shape. */
    readonly bounds: IAutoMovieWorldBounds;
    /** World metres per film second, null when no finite bound is known. */
    readonly maximumSpeed: number | null;
    /** Open continuous pieces, split wherever membership or motion changes. */
    readonly pieces: readonly IAutoMoviePerformanceReader.IPiece[];
    /** Ordered breakpoints, including both endpoints and isolated shapes. */
    readonly boundaries: readonly IAutoMoviePerformanceReader.IBoundary[];
  }

  export interface IPiece {
    readonly interval: IAutoMovieMotionInterval;
    readonly body: string;
    readonly shape: string;
    readonly bounds: IAutoMovieWorldBounds;
    /** Upper speed of every material point in m/s. Null precludes a speed proof. */
    readonly maximumSpeed: number | null;
  }

  export interface IBoundary {
    readonly filmSecond: number;
    /** Stable active shape ids. Null denotes a side outside the requested window. */
    readonly left: readonly string[] | null;
    readonly at: readonly string[];
    readonly right: readonly string[] | null;
  }

  export interface IInspection {
    readonly interval: IAutoMovieMotionInterval;
    readonly pair: readonly [first: string, second: string];
    readonly representation: "proxy" | "display";
    /** Required separation in metres, including contact at zero. */
    readonly clearance: number;
    /** Test the exact closing pose as well as the half-open interval. */
    readonly terminal?: boolean;
  }

  export interface IAssessment extends IAutoMoviePerformanceReader.IInspection {
    readonly verdict: IAutoMovieCompilerVerdict;
    /** Unresolved portions and first witnesses with the two actual shapes. */
    readonly evidence: readonly IAutoMoviePerformanceReader.IEvidence[];
  }

  export interface IEvidence {
    readonly shapes: readonly [first: string, second: string];
    readonly domain: IAutoMovieMotionInterval | IAutoMoviePerformanceReader.IInstant;
    readonly verdict: IAutoMovieCompilerVerdict;
  }

  export interface IAnchor {
    readonly name: string;
    readonly filmSecond: number;
  }

  export interface IFlight {
    readonly prop: string;
    readonly state: IAutoMovieProjectileState;
  }

  export interface IGrip {
    readonly contact: number;
    readonly displacement: IAutoMovieRigidTransform;
  }

  export interface IClinical {
    readonly pose: IAutoMovieHumanPose;
    readonly projection: IAutoMovieHumanPoseProjection;
  }

  export interface IGoalContact {
    readonly requested: IAutoMovieVector3;
    readonly actual: IAutoMovieVector3;
    readonly errorMetres: number;
    /** Null reports the residual without judging contact. Endpoint precision applies separately. */
    readonly boundMetres: number | null;
  }

  export interface ILimit {
    readonly joint: string;
    readonly axis: string;
    readonly requestedDegrees: number;
    readonly appliedDegrees: number;
    readonly actualDegrees: number;
    readonly excessDegrees: number;
  }

  type IRetained<Value> = { readonly [Key in keyof Value]: IRetained<Value[Key]> };
}
