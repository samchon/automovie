import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IComfortPart } from "../motion-measuring/IComfortPart";
import type { ICoverMeasure } from "../rig-asking/ICoverMeasure";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IKeptClearance } from "../statement-measuring/IKeptClearance";
import type { IMeasuringGround } from "../statement-measuring/IMeasuringGround";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IAskedPlace } from "./IAskedPlace";

/** Everything of one solve that stays while the pose is searched. */
export interface IPoseProblem {
  /** Present only while serving the current request. */
  readonly work?: IAutoMovieWorkObserver;

  /** Private to an unmetered search on a play's immutable inputs. */
  readonly keptClearance?: IKeptClearance;

  /** What was asked. */
  readonly props: AutoMovieKinematicsPoseSolve.IProps;

  /** The statements as they ask at this second. What a rig keeps stands under numbers below 0. */
  readonly ground: IMeasuringGround;

  /** Numbers of the statements that wish something, ascending. */
  readonly statements: readonly number[];

  /** Relations whose pinned patches prefer a common plane within their declared tilt bounds. */
  readonly patches?: ReadonlySet<number>;

  /** Numbers of the stated couplings, ascending. */
  readonly ties: readonly number[];

  /** Numbers of the additions that move a frame, ascending. */
  readonly additions: readonly number[];

  /** The unknowns in the order of the costs, in radians and metres. */
  readonly freedoms: readonly IPoseProblem.IFreedom[];

  /** The bodies that have unknowns. */
  readonly bodies: readonly IPoseProblem.IBody[];

  /** Optional O(1) map from staging body number to its unknown-body entry. */
  readonly bodyIndex?: ReadonlyMap<number, IPoseProblem.IBody>;

  /** The ranks behind the limits of the rigs, the strongest first. */
  readonly ranks: readonly IPoseProblem.IRank[];

  /** Pairs of frames that a rig keeps joined, or that lie on each other. */
  readonly joints: readonly IPoseProblem.IKeptFrames[];

  /** Chains whose free turn has a rule that counts here. */
  readonly bends: readonly IPoseProblem.IBend[];

  /** Limbs that bear on a place while the root of their body moves, by what asks for that place. */
  readonly limbs: ReadonlyMap<StatementAsk, IPoseProblem.IHungLimb>;

  /** How far those limbs reach, each measured by the first pose that has to know it. `null` where nothing bounds one. */
  readonly lengths: Map<StatementAsk, IPoseProblem.ILimb | null>;

  /** Numbers of the common masses in the ground, in their order. */
  readonly masses: readonly number[];

  /** Speeds that the statements want. Only the rates of the answer serve them. */
  readonly speeds: readonly IPoseProblem.ISpeed[];

  /** Unknowns that stay where they are as far as wishes for joints that contradict stronger ones let them. */
  readonly posture?: IPoseProblem.IPosture;

  /**
   * The wishes for a place that no pose can meet, so what they miss stays, by their numbers. Each has the
   * way in the world along which its chain ends stretched, or `null` where that place moves along. Absent,
   * none is known.
   */
  readonly beyond?: ReadonlyMap<number, IAutoMovieVector3 | null>;

  /**
   * What was left out or assumed, whatever the pose is. The search adds what it could not
   * finish.
   */
  readonly findings: StagedFinding[];
}
export namespace IPoseProblem {
  /** One unknown. */
  export interface IFreedom {
    /** Place of its body in `bodies`. */
    readonly body: number;

    /** The kind of its value. */
    readonly kind: "shift" | "spin" | "turn" | "slide";

    /** Axis of the world for a root, 0 to 2, and -1 for a coordinate. */
    readonly axis: number;

    /** Number of the coordinate, -1 for a root. */
    readonly coordinate: number;

    /** Own units in one radian or metre. */
    readonly scale: number;

    /** Radians or metres against which a change is small. */
    readonly width: number;

    /** Greatest change in one step, radians or metres. */
    readonly step: number;

    /** Cost of a squared radian or metre of departure. */
    readonly cost: number;

    /** Its comfort where nobody states its value, or `null`. */
    readonly comfort: IComfort | null;

    /** Whether nobody states its value. */
    readonly habit: boolean;
  }

  /** What a coordinate costs by itself, in its own unit. */
  export interface IComfort {
    /** Squares in rising order. */
    readonly parts: readonly IComfortPart[];

    /** The value of least cost that is nearest to rest. */
    readonly best: number;
  }

  /** One body with unknowns. */
  export interface IBody {
    /** Number in the staging. */
    readonly body: number;

    /** Its rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** Whether its root is unknown. */
    readonly root: boolean;

    /** Its first unknown. */
    readonly first: number;

    /** Number of the unknown of each coordinate, -1 for a known one. */
    readonly columns: Int32Array;

    /** Reachable joint values in a span, by coordinate, when its neighbours are known. */
    readonly travel?: ReadonlyMap<number, ITravel>;

    /** Greatest sum of joint distances from the root to a site, metres. */
    readonly reach: number;

    /** Values from which a shared turn is divided, within the ranges. */
    readonly near: Float64Array;

    /** Link index in `rig.links` for each coordinate, or -1 if absent. */
    readonly linkOf?: Int32Array;

    /** Prepared 3-axis turn joints whose attitude has an alternate Euler triple. */
    readonly mirrors?: readonly IMirror[];
  }

  /** Precomputed mirror metadata for a 3-axis turn joint with orthogonal consecutive axes. */
  export interface IMirror {
    /** Index of the first coordinate of the three-axis joint. */
    readonly first: number;

    /** Unknown column indices of the three axes. */
    readonly unknowns: readonly [number, number, number];

    /** Twice the angle in degrees between the outer axes about the middle axis. */
    readonly middleSum: number;
  }

  /** Travel from the neighbouring poses in degrees or metres. */
  export interface ITravel {
    readonly least: number;
    readonly most: number;
    readonly speed: number;
    /** The acceleration cap where it gives a tighter bound than speed on either side. */
    readonly faster?: { readonly least: boolean; readonly most: boolean; readonly acceleration: number };
  }

  /** One rank with what makes its rows. */
  export interface IRank {
    /**
     * 0 what a rig keeps, 1 what is stated, 2 what an addition moves, 3 the free turn of a
     * chain, 4 the way of a common mass.
     */
    readonly phase: number;

    /**
     * The stated rank, or 0. What a rig keeps has 0, and the couplings that are stated beside it 1. What an
     * addition asks for has 0, what stays of its frames has 1, and the level faces of paired patches have 2.
     */
    readonly rank: number;
  }

  /** The unstated axes of joints whose wishes are missed. */
  export interface IPosture {
    /** Place of the rank of those wishes in `ranks`. */
    readonly rank: number;

    /** The weight in it of each unknown. */
    readonly weights: ReadonlyMap<number, number>;

    /** All unknowns of those joints, also the axes that are stated. */
    readonly joints: ReadonlySet<number>;
  }

  /** Two frames that stay in place against each other, by a rig or because a link has to stay. */
  export interface IKeptFrames {
    /** Number under which the ground has the frames. */
    readonly number: number;

    /** Place of the body in `bodies`. */
    readonly body: number;

    /** Name of the coupling, the relation or the link in the rig. */
    readonly part: string;

    /** The frames and what holds between them. */
    readonly ask: Extract<StatementAsk, { readonly type: "hold" }>;

    /** Complete surface test in the two link frames, including interiors and round sides. */
    readonly cover?: ICoverMeasure;

    /** The outline of `a` in its own plane that `b` may not leave, or `null` where there is none. */
    readonly outline: readonly (readonly [x: number, z: number])[] | null;
  }

  /** A limb that hangs from the first joint that moves it. */
  export interface IHungLimb {
    /** The place that its end shall have. */
    readonly placed: IAskedPlace;

    /** The frame of its first joint. */
    readonly from: IAutoMovieResolvedFrame;
  }

  /** How far a limb reaches from its first joint. */
  export interface ILimb extends IHungLimb {
    /** Where its last joint lies in the frame that is placed, metres. The zero vector where the attitude of that frame is not asked. */
    readonly arm: IAutoMovieVector3;

    /** Least distance between both joints, metres: how far the folded limb still keeps them apart. */
    readonly least: number;

    /** Greatest distance between both joints, metres. */
    readonly most: number;
  }

  /** The free turn of one chain. */
  export interface IBend {
    /** Number under which the ground has the frames. */
    readonly number: number;

    /** Place of the body in `bodies`. */
    readonly body: number;

    /** Number of the end in the rig. */
    readonly end: number;
  }

  /** One wanted speed. */
  export interface ISpeed {
    /** Number under which the ground has what changes. */
    readonly number: number;

    /** Number of the statement. */
    readonly statement: number;

    /** Name of the wish in the report, or `null`. */
    readonly part: string | null;

    /** Unit of the speed. */
    readonly unit: AutoMovieStagingUnit;

    /** Greatest error that counts as met. */
    readonly tolerance: number;

    /**
     * Whether it is a wish with an answer of its own. If not, it is how a direction goes on
     * that begins to be kept here, whose six numbers count and not the speed of the frame.
     */
    readonly wished: boolean;

    /** Two frames whose relative speed counts, or a measure whose rate does. */
    readonly ask: Extract<StatementAsk, { readonly type: "hold" | "measure" }>;

    /** The bounds: of the measure, or of a direction, 0 to 5, of the second frame seen from the first. */
    readonly rows: readonly { readonly row: number; readonly least: number; readonly most: number }[];
  }
}
