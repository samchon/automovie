import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { IRollingPlan } from "../contact-resting/IRollingPlan";
import type { ITouch } from "../contact-resting/ITouch";
import type { IRateRun } from "../joint-keeping/IRateRun";
import type { isRated } from "../joint-keeping/isRated";
import type { jointRows } from "../joint-keeping/jointRows";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import type { IPreparedRoots } from "../root-carrying/IPreparedRoots";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import type { IFreeContact } from "../schedule-setting/IFreeContact";
import type { IReplay } from "../span-recalling/IReplay";
import type { strikesAt } from "../strike-resolving/strikesAt";
import type { IRigWeight } from "../target-solving/IRigWeight";
import type { prepareTargetBodies } from "../target-solving/prepareTargetBodies";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import type { IPasses } from "./IPasses";

/** A staging whose moments have their seconds, with what follows from these alone. */
export interface ITimed {
  /** Present while playing a leg whose results can be used after an edit. */
  readonly replay?: IReplay;

  /** Lazily named seconds for a pass that runs without replay history. */
  readonly names?: Pick<IReplay, "clock">;

  /** The services of this compilation. */
  readonly passes: IPasses;

  /** The staging. */
  readonly staging: IAutoMovieResolvedStaging;

  /**
   * The rigs of all bodies as they are declared, where those of `staging` bind as their ties do in one
   * leg. Absent, they are the same.
   */
  readonly rigs?: readonly IAutoMovieResolvedRig[];

  /** What a departure costs on each rig of `staging`. One without an entry is weighed where it is asked. */
  readonly weights?: Pick<ReadonlyMap<IAutoMovieResolvedRig, IRigWeight>, "get">;

  /** What each statement depends on. */
  readonly reads: IAutoMovieResolvedReads;

  /** Connected bodies that can affect the poses of a step or preview. */
  readonly targetBodies?: ReturnType<typeof prepareTargetBodies>;

  /**
   * What is read of the movement. Statements that are added stand behind the others, so its numbers
   * hold for every form of the staging. Absent, everything is read.
   */
  readonly demand?: AutoMovieKinematicsMotionDemand.IDemand;

  /** Independent paths whose clock was read but whose geometry has no reader. */
  readonly unreadWays?: ReadonlySet<number>;

  /** The seconds of all moments and the phases between them. */
  readonly schedule: IAutoMovieResolvedSchedule;

  /**
   * Number of the moment at which its steps begin, 0 for a whole staging. Everything before it is
   * finished.
   */
  readonly begin: number;

  /**
   * Number of the moment that calls off the first statement in force, or `null` when none does. The
   * seconds are those that hold as if it did not come, because nothing before it may know of it.
   */
  readonly cut: number | null;

  /** The seconds that curves wanted, each read where its duration begins. */
  readonly curved: readonly AutoMovieKinematicsMomentTimes.IWanted[];

  /**
   * For each lock with a condition the seconds in which that is met, by the number of the lock and as
   * far as they are decided. One without an entry holds nowhere yet.
   */
  readonly opened: ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>;

  /** The declared ways over their time. */
  readonly ways: readonly IPlayedWay[];

  /** Lower bounds from joints played by a way, by moment pair, when setting seconds. */
  readonly approaches?: ReadonlyMap<string, IAskedDuration>;

  /** The coordinates that run at a stated rate, each over its time. Nothing else moves one then. */
  readonly rates: readonly IRateRun[];
  /** The active intervals of each driven joint, prepared only on demand. */
  readonly rated?: ReturnType<typeof isRated.prepare>;
  /** Lock, key and release declarations of the current selection. */
  readonly jointIndex?: ReturnType<typeof jointRows.prepare>;

  /** Who holds each body in each phase. */
  readonly holders: readonly AutoMovieKinematicsHolderReading.IHeld[];

  /** What gives each root its place, for the staging, seconds, holders and ways that it names. Absent, each reader finds it. */
  readonly roots?: IPreparedRoots;

  /** Which bodies are worked on together, and in which order. */
  readonly steps: readonly AutoMovieKinematicsStretchOrder.IStep[];

  /** Contacts with something that moves whose second nobody states. Their steps find it. */
  readonly open: readonly IFreeContact[];

  /** Loose things that are run together. `steps` name them by their number. Empty until the bases are laid. */
  readonly requests: readonly ILooseRequest[];

  /** What follows from rolling, and what rolling follows from. */
  readonly rolling: IRollingPlan;

  /**
   * Frames that are where the bases, the ways and the additions alone would have them, over the
   * seconds at which they are read. They hang on the seconds and on nothing that a solve finds.
   */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /**
   * Numbers of the goals that strike a body whose departure is stated, as far as their steps have come.
   * Their end is turned and asked for the speed that this needs. Absent, none.
   */
  readonly struck?: ReadonlySet<number>;

  /** Touches that no statement foresaw, as far as earlier rounds have shown them. Absent, none. */
  readonly touches?: readonly ITouch[];

  /** Impacts shared by readers of this clock and its unchanged contact declarations. */
  readonly impacts?: ReturnType<typeof strikesAt.prepare>;

  /** Numbers of the statements whose movement lasts as short as a limit alone allows. */
  readonly hurried: readonly number[];

  /** What is played otherwise than declared at these times. Another plan of them begins without. */
  readonly told: readonly IPasses.IFinding[];
}
