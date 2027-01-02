import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerReference,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMoviePreparationHost,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieSkinRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
  AutoMoviePhysicsWaySearch,
} from "@automovie/physics";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import type { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import type { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IKeptFlights } from "../flight-timing/IKeptFlights";
import type { weighLinks } from "../tree-sweep/weighLinks";

/**
 * The services that one compilation calls, bound to its request.
 *
 * Those with a unit are recorded, and the unit names the thing whose answer this is, so
 * that an edit replaces it. The others cost less than a record.
 */
export interface IPasses {
  /** Whether the declaration prescribes independent bases with no other motion to solve. */
  readonly canPlayBase?: (staging: IAutoMovieResolvedStaging, check?: IPasses["checkBase"]) => boolean;

  /**
   * Staging second of a point request. Every fit of the played movement reads its law there on both sides,
   * through `requestedInstants`. Absent when a time is asked for.
   */
  readonly requestedSecond?: number;
  /**
   * Optional work counter for this play, charged before the work begins.
   *
   * It never changes a motion or a finding. A bounded experiment throws here instead of
   * letting unpaid work begin, and the play then leaves no answer. `unresolved` names the
   * last complete state and what is still open there.
   */
  readonly debit?: (
    resource: "attempts" | "renewals" | "drafts" | "retimes" | "boundaries" |
      "occurrences" | "dependencies" | "operations" | "traversed",
    count?: number,
    unresolved?: () => string,
  ) => void;
  /** Reserve live storage before allocation and return its release. */
  readonly reserve?: (bytes: number) => () => void;
  /** Observe a switch to the conservative path before it starts. */
  readonly onFallback?: () => void;

  readonly admitRig: IPasses.IRecorded<typeof AutoMovieKinematicsRigAdmission.admit>;
  /** Whether this admission ignores the named follower list for every rig in this declaration. */
  readonly canOmitRigNames?: (admit: IPasses["admitRig"], staging: IAutoMovieStaging) => boolean;
  readonly readStaging: IPasses.IRecorded<typeof AutoMovieKinematicsStagingReading.read>;
  readonly findReads: IPasses.IRecorded<typeof AutoMovieKinematicsStatementReads.find>;
  readonly layWay: IPasses.IRecorded<typeof AutoMovieKinematicsPathLaying.lay>;
  readonly timeWay: IPasses.IRecorded<typeof AutoMovieKinematicsPathTiming.time>;
  readonly playWay: IPasses.IRecorded<typeof AutoMovieKinematicsPathPlaying.play>;
  readonly solveTimes: IPasses.IRecorded<typeof AutoMovieKinematicsMomentTimes.solve>;
  readonly layBase: IPasses.IRecorded<typeof AutoMovieKinematicsBaseLaying.lay>;
  readonly placeContacts: IPasses.IRecorded<typeof AutoMovieKinematicsContactPlacing.place>;
  /** Whether another joint or a cover constrains this coordinate in this play. */
  readonly isTied?: (rig: IAutoMovieResolvedRig, coordinate: number) => boolean;
  readonly solvePose: IPasses.IRecorded<typeof AutoMovieKinematicsPoseSolve.solve>;
  readonly layApproach: IPasses.IRecorded<typeof AutoMovieKinematicsApproachLaying.lay>;
  readonly moveMass: IPasses.IRecorded<typeof AutoMovieKinematicsMassMovement.move>;
  readonly fly: IPasses.IRecorded<typeof AutoMoviePhysicsFlight.fly>;
  /** Prepare the named layer in the wearer's model frame for this play. */
  readonly fitLayer?: (
    dressing: IAutoMovieCompilerReference<"dressing">,
    layer: string,
  ) => IAutoMovieStagingResult<{
    readonly layer: IAutoMovieModelProducts.ILayer;
    readonly rig: IAutoMovieSkinRig;
    /** Release the fitted output after each read, including a failed read. */
    readonly release?: () => void;
    readonly read: (
      posed: AutoMovieGeometryRigPoseOperations.IPosedRig,
    ) => IAutoMovieStagingResult<Float32Array, null>;
  }, null>;
  readonly simulateLoose: IPasses.IRecorded<typeof AutoMoviePhysicsLooseSimulation.simulate>;
  readonly followLoose: IPasses.IRecorded<typeof AutoMoviePhysicsLooseFollowing.follow>;
  readonly prepareClearance: IPasses.IRecorded<typeof AutoMovieKinematicsClearanceMeasuring.prepare>;
  readonly measureClearances: IPasses.IRecorded<typeof AutoMovieKinematicsClearanceMeasuring.measure>;
  readonly checkBase: IPasses.IRecorded<typeof AutoMovieKinematicsBaseChecking.check>;
  readonly writeMotion: IPasses.IRecorded<typeof AutoMovieKinematicsMotionWriting.write>;
  readonly reportStaging: IPasses.IRecorded<typeof AutoMovieKinematicsStagingReporting.report>;
  readonly cutPhases: typeof AutoMovieKinematicsPhaseCut.cut;
  readonly readHolders: typeof AutoMovieKinematicsHolderReading.read;
  readonly orderStretches: typeof AutoMovieKinematicsStretchOrder.order;
  readonly orderSolve: typeof AutoMovieKinematicsSolveOrder.order;
  /** Prepare an order reader for one play. Absent, use the local reader. */
  readonly bindOrder?: () => IPasses["orderSolve"];
  readonly readContacts: typeof AutoMovieKinematicsContactReading.read & {
    /** The stock reader's staging preparation when only the bearing at the anchor is needed. */
    readonly prepareContactStage?: IPasses["prepareSurfaces"];
  };
  readonly measureSupport: typeof AutoMovieKinematicsMassSupport.measure;
  readonly boundReach: typeof AutoMovieKinematicsReach.bound;
  readonly shapeStep: typeof AutoMovieKinematicsEasedStep.shape;
  readonly joinPoses: typeof AutoMovieKinematicsPoseJoining.join;
  readonly readClearances: typeof AutoMovieKinematicsClearanceMeasuring.read;
  readonly findWay: typeof AutoMoviePhysicsWaySearch.find;
  readonly foldMotion: typeof AutoMovieKinematicsMotionFolding.fold;
  readonly sweepTree: typeof AutoMovieKinematicsTreeSweep.sweep;
  readonly placeFrames: typeof AutoMovieKinematicsFrameReading.place;

  /**
   * Gives the masses of the links of a rig with a warning for each one that is assumed, found once
   * for all that one request asks. Absent, each question weighs the links itself.
   */
  readonly weighRig?: (rig: IAutoMovieResolvedRig) => ReturnType<typeof weighLinks>;

  /** The flights that the legs of one compile have found. Absent, each question flies its own. */
  readonly flights?: IKeptFlights;

  /**
   * Gives a staging or a motion whose bodies hand on the solids that the session keeps for their
   * rigs. The services above do so themselves. Whoever asks another one that lays a line or lets
   * two surfaces meet gives it this. It holds functions, so it enters no record.
   */
  readonly prepareSurfaces: <Stage extends { readonly bodies: readonly { readonly rig: IAutoMovieResolvedRig }[] }>(
    stage: Stage,
  ) => Stage;

  /**
   * Gives where the bodies of a staging begin, kept by a play for everything that asks in it.
   * Absent, `placeStarts` places them for each question.
   */
  readonly startsOf?: (
    staging: IAutoMovieResolvedStaging,
  ) => IAutoMovieStagingResult<IAutoMovieResolvedPose>;

  /**
   * Optional progress hook injected by the host or caller. When absent, statement work reports nothing
   * and never reads ambient globals.
   */
  readonly progress?: IAutoMoviePreparationHost["__automovieMotionProgress"];

  /**
   * Names something that is played otherwise than it was declared, at its place in the
   * staging. The work goes on after it.
   *
   * With the second of which it speaks it goes when a later leg of the staging moves that body
   * otherwise from before that second on. Without one the begin of its statement counts.
   */
  readonly tell: (finding: IPasses.IFinding, second?: number) => void;
}
export namespace IPasses {
  /** What is not as it was declared, at a place of the staging. */
  export type IFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

  /** A service whose answers are kept, each under the name of what it belongs to. */
  export type IRecorded<Service> = Service extends (
    props: infer Props,
  ) => IAutoMovieStagingResult<infer Value, infer Fallback>
    ? (unit: string, props: Props) => IAutoMovieStagingResult<Value, Fallback>
    : never;
}
