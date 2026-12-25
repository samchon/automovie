import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsApproachLaying,
  AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsContactPlacing,
  AutoMovieKinematicsContactReading,
  AutoMovieKinematicsEasedStep,
  AutoMovieKinematicsFrameReading,
  AutoMovieKinematicsHolderReading,
  AutoMovieKinematicsMassMovement,
  AutoMovieKinematicsMassSupport,
  AutoMovieKinematicsMomentTimes,
  AutoMovieKinematicsMotionFolding,
  AutoMovieKinematicsMotionWriting,
  AutoMovieKinematicsPathLaying,
  AutoMovieKinematicsPathPlaying,
  AutoMovieKinematicsPathTiming,
  AutoMovieKinematicsPhaseCut,
  AutoMovieKinematicsPoseJoining,
  AutoMovieKinematicsPoseSolve,
  AutoMovieKinematicsReach,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsSolveOrder,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsStagingReporting,
  AutoMovieKinematicsStatementReads,
  type AutoMovieKinematicsStepPlaying,
  AutoMovieKinematicsStretchOrder,
  AutoMovieKinematicsTreeSweep,
} from "@automovie/kinematics";
import {
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
  AutoMoviePhysicsWaySearch,
} from "@automovie/physics";

import { registerSurfaces } from "./registerSurfaces";

/**
 * Give each costly service a record in the session, once for all stagings.
 *
 * The unit is the identity of an answer, so an edit replaces the old one. An answer is used
 * again only for an equal input, so a unit that two calls share costs time and changes none.
 *
 * What the passes tell goes nowhere until a compilation says where it wants it.
 */
export function registerPasses(
  records: IAutoMovieCompilerRecords,
): (context: IAutoMovieCompilerQueryContext) => AutoMovieKinematicsStepPlaying.IPasses {
  const surfaces: ReturnType<typeof registerSurfaces> = registerSurfaces(records);
  const keep = <Props, Value, Fallback>(
    name: string,
    service: (props: Props) => IAutoMovieStagingResult<Value, Fallback>,
    stand: (context: IAutoMovieCompilerQueryContext, props: Props) => Props = (_context, props) => props,
  ): Kept<Props, Value, Fallback> => {
    const run: (
      context: IAutoMovieCompilerQueryContext,
      input: { readonly unit: string; readonly props: Props },
    ) => IAutoMovieStagingResult<Value, Fallback> = records.record<
      { readonly unit: string; readonly props: Props },
      Value,
      AutoMovieStagingFindingKind,
      Fallback
    >({
      name: `stagingCompilation.${name}`,
      identity: (input) => input.unit,
      compute: (context, input) => service(stand(context, input.props)),
    });
    return (context) => (unit, props) => run(context, { unit, props });
  };
  /** What a service is asked, with the solids of the bodies of its staging at hand. */
  const staged = <Props extends { readonly staging: IAutoMovieResolvedStaging }>(
    context: IAutoMovieCompilerQueryContext,
    props: Props,
  ): Props => ({ ...props, staging: surfaces(context)(props.staging) });

  const admitRig = keep("rig", AutoMovieKinematicsRigAdmission.admit);
  const readStaging = keep("reading", AutoMovieKinematicsStagingReading.read);
  const findReads = keep("reads", AutoMovieKinematicsStatementReads.find);
  const layWay = keep("way", AutoMovieKinematicsPathLaying.lay);
  const timeWay = keep("wayTiming", AutoMovieKinematicsPathTiming.time);
  const playWay = keep("wayPlayed", AutoMovieKinematicsPathPlaying.play);
  const solveTimes = keep("times", AutoMovieKinematicsMomentTimes.solve);
  const layBase = keep("base", AutoMovieKinematicsBaseLaying.lay, staged);
  const placeContacts = keep("places", AutoMovieKinematicsContactPlacing.place, staged);
  const solvePose = keep("pose", AutoMovieKinematicsPoseSolve.solve, staged);
  const layApproach = keep("approach", AutoMovieKinematicsApproachLaying.lay);
  const moveMass = keep("mass", AutoMovieKinematicsMassMovement.move);
  const fly = keep("flight", AutoMoviePhysicsFlight.fly);
  const simulateLoose = keep("loose", AutoMoviePhysicsLooseSimulation.simulate);
  const followLoose = keep("lag", AutoMoviePhysicsLooseFollowing.follow);
  const prepareClearance = keep(
    "solids",
    AutoMovieKinematicsClearanceMeasuring.prepare,
  );
  const measureClearances = keep(
    "clearances",
    AutoMovieKinematicsClearanceMeasuring.measure,
  );
  const checkBase = keep("check", AutoMovieKinematicsBaseChecking.check, staged);
  const writeMotion = keep("motion", AutoMovieKinematicsMotionWriting.write);
  const reportStaging = keep(
    "report",
    AutoMovieKinematicsStagingReporting.report,
    (context, props) => ({ ...staged(context, props), motion: surfaces(context)(props.motion) }),
  );

  return (context) => ({
    admitRig: admitRig(context),
    readStaging: readStaging(context),
    findReads: findReads(context),
    layWay: layWay(context),
    timeWay: timeWay(context),
    playWay: playWay(context),
    solveTimes: solveTimes(context),
    layBase: layBase(context),
    placeContacts: placeContacts(context),
    solvePose: solvePose(context),
    layApproach: layApproach(context),
    moveMass: moveMass(context),
    fly: fly(context),
    simulateLoose: simulateLoose(context),
    followLoose: followLoose(context),
    prepareClearance: prepareClearance(context),
    measureClearances: measureClearances(context),
    checkBase: checkBase(context),
    writeMotion: writeMotion(context),
    reportStaging: reportStaging(context),
    cutPhases: AutoMovieKinematicsPhaseCut.cut,
    readHolders: AutoMovieKinematicsHolderReading.read,
    orderStretches: AutoMovieKinematicsStretchOrder.order,
    orderSolve: AutoMovieKinematicsSolveOrder.order,
    readContacts: (props) => AutoMovieKinematicsContactReading.read(staged(context, props)),
    measureSupport: AutoMovieKinematicsMassSupport.measure,
    boundReach: AutoMovieKinematicsReach.bound,
    shapeStep: AutoMovieKinematicsEasedStep.shape,
    joinPoses: AutoMovieKinematicsPoseJoining.join,
    readClearances: AutoMovieKinematicsClearanceMeasuring.read,
    findWay: AutoMoviePhysicsWaySearch.find,
    foldMotion: AutoMovieKinematicsMotionFolding.fold,
    sweepTree: AutoMovieKinematicsTreeSweep.sweep,
    placeFrames: (props) => AutoMovieKinematicsFrameReading.place(surfaces(context)(props)),
    prepareSurfaces: surfaces(context),
    tell: () => undefined,
  });
}

/** A service with its answers in the session. */
type Kept<Props, Value, Fallback> = (
  context: IAutoMovieCompilerQueryContext,
) => (unit: string, props: Props) => IAutoMovieStagingResult<Value, Fallback>;
