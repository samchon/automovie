import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type { IAutoMovieMotionFacialMixPolicy } from "../expression";
import type { IAutoMovieHumanConstructionInput } from "../human";
import type { IAutoMoviePose } from "../pose";
import type { IAutoMovieMotionActionCue } from "./IAutoMovieMotionActionCue";
import type { IAutoMovieMotionActionJoin } from "./IAutoMovieMotionActionJoin";
import type { IAutoMovieMotionActionShare } from "./IAutoMovieMotionActionShare";
import type { IAutoMovieMotionBeat } from "./IAutoMovieMotionBeat";
import type { IAutoMovieMotionClinicalPose } from "./IAutoMovieMotionClinicalPose";
import type { IAutoMovieMotionExaggeratedWindow } from "./IAutoMovieMotionExaggeratedWindow";
import type { IAutoMovieMotionHitCue } from "./IAutoMovieMotionHitCue";
import type { IAutoMovieIndexedSoftCloth } from "../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieMotionKinematicWindow } from "./IAutoMovieMotionKinematicWindow";
import type { IAutoMovieMotionLattice } from "./IAutoMovieMotionLattice";
import type { IAutoMovieMotionPlacement } from "./IAutoMovieMotionPlacement";
import type { IAutoMovieMotionSimulatedWindow } from "./IAutoMovieMotionSimulatedWindow";
import type { IAutoMovieMotionSpawn } from "./IAutoMovieMotionSpawn";
import type { IAutoMovieMotionSustainedForce } from "./IAutoMovieMotionSustainedForce";
import type { IAutoMovieMotionTextile } from "./IAutoMovieMotionTextile";
import type { IAutoMovieMotionBinding } from "./command/IAutoMovieMotionBinding";
import type { IAutoMovieMotionDefinition } from "./command/IAutoMovieMotionDefinition";
import type { IAutoMovieMotionGazeAlternation } from "./command/IAutoMovieMotionGazeAlternation";
import type { IAutoMovieMotionMovementClothFollow } from "./command/movement/IAutoMovieMotionMovementClothFollow";
import type { IAutoMovieMotionMovementMate } from "./command/movement/IAutoMovieMotionMovementMate";
import type { IAutoMovieMotionHumanForceImpulseInput } from "./human/contact/IAutoMovieMotionHumanForceImpulseInput";
import type { IAutoMovieMotionHumanCueTrack } from "./human/performance/IAutoMovieMotionHumanCueTrack";
import type { IAutoMovieMotionHumanPerformance } from "./human/performance/IAutoMovieMotionHumanPerformance";
import type { IAutoMovieMotionHumanLayer } from "./human/templates/interaction/IAutoMovieMotionHumanLayer";
import type { IAutoMovieMotionHumanPerformer } from "./human/templates/interaction/IAutoMovieMotionHumanPerformer";
import type { IAutoMovieMotionHumanProp } from "./human/templates/interaction/IAutoMovieMotionHumanProp";
import type { IAutoMovieMotionHumanResponse } from "./human/templates/interaction/IAutoMovieMotionHumanResponse";
import type { IAutoMovieMotionHumanSoftCord } from "./human/templates/interaction/IAutoMovieMotionHumanSoftCord";
import type { IAutoMovieIntentUntilProximity } from "./schedule/IAutoMovieIntentUntilProximity";
import type { IAutoMovieMotionPose } from "./schedule/IAutoMovieMotionPose";
import type { IAutoMovieScheduleCue } from "./schedule/IAutoMovieScheduleCue";
import type { IAutoMovieMotionSpeechCue } from "./speech/IAutoMovieMotionSpeechCue";
import type { IAutoMovieMotionSpeechTrack } from "./speech/IAutoMovieMotionSpeechTrack";

/**
 * A performance depends only on the stage it explicitly requests.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieMotionPerformance extends IAutoMovieCompilerNode {
  readonly type: "performance";
  /** Omit for independent motion. An unresolved support or fixture refuses. */
  readonly environment?: IAutoMovieCompilerUse<IAutoMovieEnvironmentDeclaration>;
  /**
   * Participants and their action bindings.
   *
   * The compiler solves coupled poses together. If it cannot establish
   * compatible poses, it reports the affected actions without publishing
   * the last iteration as a solution.
   */
  readonly performers: readonly IAutoMovieMotionPerformance.IPerformer[];
  /** Synchronized material contacts between declared performers on the film clock. */
  readonly groupContacts?: readonly IAutoMovieMotionHumanPerformance.IGroupContacts[];
  /**
   * Seeded alternations on the film clock, independent of action boundaries.
   * Omit or pass an empty list to leave gaze to the performer's actions.
   * Gaps leave those actions in control. Refuse overlapping gaze drivers on
   * the same performer and spans outside the performance.
   */
  readonly gazes?: readonly IAutoMovieMotionGazeAlternation[];
  /**
   * Lines spoken on the film clock, independent of action boundaries. Omit or
   * pass an empty list for a performance without speech of its own. Refuse two
   * lines of one performer that overlap or share an id.
   */
  readonly speech?: readonly IAutoMovieMotionSpeechTrack[];
  /** Named film-clock tracks independent of any action or edit. */
  readonly cues?: Readonly<Record<string, readonly IAutoMovieScheduleCue[] | IAutoMovieMotionHumanCueTrack>>;
  /**
   * Passive or manipulated objects. Ids share the performer namespace.
   *
   * A seat, prop point or socket may name a moving performer directly.
   * Resolve it on the performer's posed model, including joint travel.
   * Refuse missing sites, dependency cycles and competing root drivers.
   * Never declare a second prop to mirror an existing performer.
   */
  readonly props?: readonly IAutoMovieMotionPerformance.IProp[];
  /** World impulses and forces, independent of an action's lifetime. */
  readonly forces?: readonly (
    | IAutoMovieMotionHumanForceImpulseInput
    | IAutoMovieMotionSustainedForce
  )[];
  /**
   * Evaluate these windows on the film clock.
   *
   * Omit or pass an empty list for ordinary kinematic playback without
   * receipts. Refuse windows outside the performance.
   */
  readonly simulations?: readonly IAutoMovieMotionPerformance.ISimulationWindow[];
}

export namespace IAutoMovieMotionPerformance {
  /** Only a simulated or exaggerated window needs tracking inputs. */
  export type ISimulationWindow =
    | IAutoMovieMotionKinematicWindow
    | IAutoMovieMotionSimulatedWindow
    | IAutoMovieMotionExaggeratedWindow;

  /** The compiler derives moving sites, articulation and particle trajectories. */
  export interface IProp extends IAutoMovieCompilerNode, Pick<IAutoMovieMotionHumanProp,
    "frame" | "points" | "held" | "mounted" | "worn" | "fixed" | "softSpan" | "tethers"
  > {
    /** Optional rest asset providing collision, mass, affordances and joint data. */
    readonly subject?: IAutoMovieMotionSpawn["subject"];
    /**
     * Absolute entry coordinates keyed by the link each independent joint
     * moves. Use metres for sliders and unwrapped degrees for hinges.
     * Hold each coordinate until driven, including throughout an undriven
     * performance. Omitted joints start at rest or follow their coupling.
     * Refuse unknown links, dependent axes and out-of-range values.
     */
    readonly travels?: Readonly<IAutoMovieMotionPose["travels"]>;
    /**
     * Stage this dependent prop on a carrier or wearer at entry.
     *
     * A socket's blade must identify this prop. Resolve the pair together
     * before drawing or returning the blade. Refuse another simultaneous
     * mount, hold or fixed root and any cyclic attachment.
     */
    readonly mate?: IAutoMovieMotionMovementMate["seat"];
    /** Omit for a prop without deformable material. */
    readonly soft?:
      | IAutoMovieMotionMovementClothFollow
      | IAutoMovieMotionTextile
      | IAutoMovieMotionHumanSoftCord
      | IAutoMovieMotionLattice
      | IAutoMovieIndexedSoftCloth;
    /**
     * Let the parts of `subject` that declare how they yield give way. The rigid
     * rest keeps every grip, seat and contact, and the yielding parts follow it
     * without moving the body. Omit to keep every part rigid.
     */
    readonly yields?: true;
    /** The named output supplies travel in the articulation's own units. */
    readonly tracks?: readonly IAutoMovieMotionPerformance.ITrack[];
  }

  /** A placement owns initial conditions and stream identity independently. */
  export interface IPerformer extends IAutoMovieCompilerNode {
    /** Refuse duplicate control of one placement or motion of a welded part. */
    readonly source: IAutoMovieMotionSpawn | IAutoMovieMotionPlacement;
    /**
     * Select independent surface demands on this same rig.
     *
     * Each reference must match its role and the source human, including through a dressing.
     * Omitted roles use only what the source already supplies.
     */
    readonly skins?: {
      readonly [Role in IAutoMovieHumanConstructionInput["detail"]]?: IAutoMovieCompilerUse<
        IAutoMovieHumanConstructionInput & Readonly<Record<"detail", Role>>
      >;
    };
    /** Omit for the subject's rest pose. */
    readonly pose?: IAutoMoviePose | IAutoMovieMotionClinicalPose;
    /** Same rig, independent traits and abilities. Missing required skills refuse. */
    readonly profile?: Pick<IAutoMovieMotionHumanPerformer,
      "proficiency" | "skills" | "dominance" | "attributes" | "style" | "ready"
    >;
    /** Whole-performance or explicitly scheduled additive movement. */
    readonly layers?: readonly IAutoMovieMotionHumanLayer.IInput[];
    /**
     * How this face carries several tiers at once. Omit for a face on which no
     * two of them meet. Refuse a meeting of an expression with a passing trace
     * or with speech on one channel without it.
     */
    readonly face?: IAutoMovieMotionFacialMixPolicy;
    /** No stochastic variation without a declared stream. */
    readonly seed?: number | string;
    /** An empty track holds the entry pose. */
    readonly actions: readonly IAutoMovieMotionPerformance.IAction[];
  }

  /** One call on a performer's film clock. Repeated calls retain distinct ids. */
  export interface IAction extends IAutoMovieCompilerNode {
    readonly program: IAutoMovieCompilerUse<IAutoMovieMotionDefinition>;
    readonly bindings: readonly IAutoMovieMotionBinding[];
    /** A role within a shared act. Omit for an independent action. */
    readonly role?: string;
    /** Id of the action to overlay on this performer. Omit for the base track. */
    readonly overlay?: string;
    /** Film instant, track event or latest named exit. Omission continues the track. */
    readonly at?: IAutoMovieMotionPerformance.IStart;
    /**
     * Stop on a selected instant, realized share or geometric proximity.
     * Resolve a share or an instant of this action on its uncut clock.
     * Keep the named boundary instant in the played prefix.
     */
    readonly until?: IAutoMovieMotionActionShare | IAutoMovieMotionPerformance.ICue | IAutoMovieIntentUntilProximity;
    /**
     * The next base action of this performer, entering at the cut. Identify
     * it by its placement id. Select each cut rule by the opposite action's
     * playing name, then family, then `any`. A selected rule with no eligible
     * window refuses the cut. Both ends of a source window are inclusive.
     *
     * A source `interrupts` rule or a target `accepts` rule must authorize
     * the cut. A declared `accepts` table must admit this source. When both
     * rules apply they must agree on the transition and target entry.
     */
    readonly interruptedBy?: IAutoMovieMotionPerformance.IActionKey;
    /** Omit to keep the law's feasible timing. */
    readonly duration?: IAutoMovieMotionPerformance.IDuration;
    /** Constrain internal instants without rescaling the entire action. */
    readonly pins?: readonly IAutoMovieMotionPerformance.IPin[];
  }

  export interface IActionKey {
    readonly performer: string;
    readonly action: string;
  }

  export type ICue =
    | IAutoMovieMotionBeat
    | IAutoMovieMotionActionCue
    | IAutoMovieMotionHitCue
    | IAutoMovieMotionSpeechCue;

  export type IStart =
    | number
    | (IAutoMovieMotionPerformance.ICue & IAutoMovieMotionPerformance.IResponse)
    | IAutoMovieMotionActionJoin;

  export interface IResponse {
    /** Apply this actor's response after the cue offset. Omit for no delay. */
    readonly latency?: IAutoMovieMotionHumanResponse.Latency;
  }

  export interface IPin {
    readonly name: string;
    readonly at: IAutoMovieMotionPerformance.IStart;
  }

  export interface IDuration {
    readonly policy: "exact" | "target" | "maximum";
    /** Film seconds. */
    readonly seconds: number;
  }

  export interface ITrack extends Omit<
    IAutoMovieMotionHumanProp.ITrack,
    "travel"
  > {
    readonly travel: IAutoMovieMotionPerformance.ITravel;
  }

  export interface ITravel extends IAutoMovieMotionPerformance.IActionKey {
    readonly output: string;
  }
}
