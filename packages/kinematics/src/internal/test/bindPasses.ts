import type { IAutoMovieStagingResult } from "@automovie/interface";
import {
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
  AutoMoviePhysicsWaySearch,
} from "@automovie/physics";

import { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPasses } from "../leg-solving/IPasses";

/**
 * The passes of a staging without a session: each service is called at once and nothing is kept.
 *
 * Solids are prepared by whoever first asks for them, and what the passes tell goes nowhere.
 */
export function bindPasses(): IPasses {
  return {
    admitRig: at(AutoMovieKinematicsRigAdmission.admit),
    readStaging: at(AutoMovieKinematicsStagingReading.read),
    findReads: at(AutoMovieKinematicsStatementReads.find),
    layWay: at(AutoMovieKinematicsPathLaying.lay),
    timeWay: at(AutoMovieKinematicsPathTiming.time),
    playWay: at(AutoMovieKinematicsPathPlaying.play),
    solveTimes: at(AutoMovieKinematicsMomentTimes.solve),
    layBase: at(AutoMovieKinematicsBaseLaying.lay),
    placeContacts: at(AutoMovieKinematicsContactPlacing.place),
    solvePose: at(AutoMovieKinematicsPoseSolve.solve),
    layApproach: at(AutoMovieKinematicsApproachLaying.lay),
    moveMass: at(AutoMovieKinematicsMassMovement.move),
    fly: at(AutoMoviePhysicsFlight.fly),
    simulateLoose: at(AutoMoviePhysicsLooseSimulation.simulate),
    followLoose: at(AutoMoviePhysicsLooseFollowing.follow),
    prepareClearance: at(AutoMovieKinematicsClearanceMeasuring.prepare),
    measureClearances: at(AutoMovieKinematicsClearanceMeasuring.measure),
    checkBase: at(AutoMovieKinematicsBaseChecking.check),
    writeMotion: at(AutoMovieKinematicsMotionWriting.write),
    reportStaging: at(AutoMovieKinematicsStagingReporting.report),
    cutPhases: AutoMovieKinematicsPhaseCut.cut,
    readHolders: AutoMovieKinematicsHolderReading.read,
    orderStretches: AutoMovieKinematicsStretchOrder.order,
    orderSolve: AutoMovieKinematicsSolveOrder.order,
    readContacts: AutoMovieKinematicsContactReading.read,
    measureSupport: AutoMovieKinematicsMassSupport.measure,
    boundReach: AutoMovieKinematicsReach.bound,
    shapeStep: AutoMovieKinematicsEasedStep.shape,
    joinPoses: AutoMovieKinematicsPoseJoining.join,
    readClearances: AutoMovieKinematicsClearanceMeasuring.read,
    findWay: AutoMoviePhysicsWaySearch.find,
    foldMotion: AutoMovieKinematicsMotionFolding.fold,
    sweepTree: AutoMovieKinematicsTreeSweep.sweep,
    placeFrames: AutoMovieKinematicsFrameReading.place,
    prepareSurfaces: (stage) => stage,
    tell: () => undefined,
  };
}

/** A service under the name of a unit, which only a session needs. */
const at = <Props, Value, Fallback>(
  service: (props: Props) => IAutoMovieStagingResult<Value, Fallback>,
) => (_unit: string, props: Props): IAutoMovieStagingResult<Value, Fallback> => service(props);
