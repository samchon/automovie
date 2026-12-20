import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type { IAutoMovieHumanConstructionInput, IAutoMovieHumanInput } from "../human";
import type { IAutoMoviePose } from "../pose";
import type { IAutoMovieMotionPlacement } from "./IAutoMovieMotionPlacement";
import type { IAutoMovieMotionSpawn } from "./IAutoMovieMotionSpawn";
import type { IAutoMovieMotionBinding } from "./command/IAutoMovieMotionBinding";
import type { IAutoMovieMotionDefinition } from "./command/IAutoMovieMotionDefinition";
import type { IAutoMovieMotionHumanForceImpulseInput } from "./human/contact/IAutoMovieMotionHumanForceImpulseInput";
import type { IAutoMovieMotionHumanCueTrack } from "./human/performance/IAutoMovieMotionHumanCueTrack";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";
import type { IAutoMovieMotionHumanLayer } from "./human/templates/interaction/IAutoMovieMotionHumanLayer";
import type { IAutoMovieMotionHumanPerformer } from "./human/templates/interaction/IAutoMovieMotionHumanPerformer";
import type { IAutoMovieMotionHumanProp } from "./human/templates/interaction/IAutoMovieMotionHumanProp";
import type { IAutoMovieMotionHumanSoftTextile } from "./human/templates/interaction/IAutoMovieMotionHumanSoftTextile";
import type { IAutoMovieMotionHumanSustainedForce } from "./human/templates/interaction/IAutoMovieMotionHumanSustainedForce";
import type { IAutoMovieMotionHumanSustainedForceConstant } from "./human/templates/interaction/IAutoMovieMotionHumanSustainedForceConstant";
import type { IAutoMovieScheduleCue } from "./schedule/IAutoMovieScheduleCue";

/** A performance depends only on the stage it explicitly requests. */
export interface IAutoMovieMotionPerformance extends IAutoMovieCompilerNode {
  readonly type: "performance";
  /** Omit for independent motion. An unresolved support or fixture refuses. */
  readonly environment?: IAutoMovieCompilerUse<IAutoMovieEnvironmentDeclaration>;
  readonly performers: readonly IAutoMovieMotionPerformance.IPerformer[];
  /** Named film-clock tracks independent of any action or edit. */
  readonly cues?: Readonly<Record<string, readonly IAutoMovieScheduleCue[] | IAutoMovieMotionHumanCueTrack>>;
  /** Passive or manipulated objects. Ids share the performer namespace. */
  readonly props?: readonly IAutoMovieMotionPerformance.IProp[];
  /** World impulses and forces, independent of an action's lifetime. */
  readonly forces?: readonly (
    | IAutoMovieMotionHumanForceImpulseInput
    | (Omit<IAutoMovieMotionHumanSustainedForce, "force"> & {
        /** Select one force from a placed action, in world newtons. Resolve against this subject and site. */
        readonly force: IAutoMovieMotionHumanSustainedForceConstant | {
          readonly type: "action";
          readonly source: IAutoMovieMotionPerformance.IActionKey;
          readonly output: string;
        };
      })
  )[];
  /** Empty or absent keeps all motion kinematic. */
  readonly simulations?: readonly IAutoMovieMotionHumanSimulationWindow[];
}

export namespace IAutoMovieMotionPerformance {
  /** The compiler derives moving sites, articulation and particle trajectories. */
  export interface IProp extends IAutoMovieCompilerNode, Pick<IAutoMovieMotionHumanProp,
    "frame" | "points" | "held" | "mounted" | "worn" | "fixed" | "softSpan" | "tethers"
  > {
    /** Optional rest asset providing collision, mass, affordances and joint data. */
    readonly subject?: IAutoMovieMotionSpawn["subject"];
    /** Textile measurements come from this prop's declared subject. */
    readonly soft?: Exclude<IAutoMovieMotionHumanProp.ISoftDomain, IAutoMovieMotionHumanSoftTextile>
      | Omit<IAutoMovieMotionHumanSoftTextile, "model">;
    /** The named output supplies travel in the articulation's own units. */
    readonly tracks?: readonly (Omit<IAutoMovieMotionHumanProp.ITrack, "travel"> & {
      readonly travel: IActionKey & { readonly output: string };
    })[];
  }

  /** A placement owns initial conditions and stream identity independently. */
  export interface IPerformer extends IAutoMovieCompilerNode {
    /** Refuse duplicate control of one placement or motion of a welded part. */
    readonly source: IAutoMovieMotionSpawn | IAutoMovieMotionPlacement;
    /**
     * Select independent surface demands on this same rig. Each reference
     * must match its role and the source human, including through a dressing.
     * Omitted roles use only what the source already supplies.
     */
    readonly skins?: {
      readonly [Role in IAutoMovieHumanConstructionInput["detail"]]?: IAutoMovieCompilerUse<
        IAutoMovieHumanConstructionInput & { readonly detail: Role }
      >;
    };
    /** Omit for the subject's rest pose. */
    readonly pose?: IAutoMoviePose | { readonly type: "clinical"; readonly pose: IAutoMovieHumanInput.IPose };
    /** Same rig, independent traits and abilities. Missing required skills refuse. */
    readonly profile?: Pick<IAutoMovieMotionHumanPerformer,
      "proficiency" | "skills" | "dominance" | "attributes" | "style" | "ready"
    >;
    /** Whole-performance or explicitly scheduled additive movement. */
    readonly layers?: readonly IAutoMovieMotionHumanLayer.IInput[];
    /** No stochastic variation without a declared stream. */
    readonly seed?: number | string;
    /** An empty track holds the entry pose. */
    readonly actions: readonly IAction[];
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
    readonly at?: IStart;
    /** Interrupt after a share of the realized span, or at a named cue. */
    readonly until?: { readonly type: "share"; readonly ratio: number } | ICue | IBeat;
    /** A different action may interrupt only if both cut policies admit it. */
    readonly interruptedBy?: IActionKey;
    /** Seconds on the film clock. Omit to keep the law's feasible timing. */
    readonly duration?: { readonly policy: "exact" | "target" | "maximum"; readonly seconds: number };
    /** Constrain internal instants without rescaling the entire action. */
    readonly pins?: readonly { readonly name: string; readonly at: IStart }[];
  }

  export interface IActionKey {
    readonly performer: string;
    readonly action: string;
  }

  export interface IBeat {
    readonly track: string;
    readonly event: string;
    /** Zero-based occurrence among events of this name. */
    readonly index: number;
    readonly offset?: number;
  }

  /** A join waits for the latest exit, including each listed overlay. */
  export type IStart = number | ICue | IBeat | { readonly after: readonly [IActionKey, ...IActionKey[]] };

  /** Reference a named action or event without a dependency on an edit. */
  export interface ICue {
    readonly performer: string;
    readonly anchor: string;
    readonly calls: readonly string[];
    readonly iterations: readonly ("first" | "last" | number)[];
    readonly name: string;
    /** Signed film seconds after the selected occurrence. */
    readonly offset: number;
  }
}
