import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IHumanArmSurfaceLiftReading } from "../../arm-contact/surface/IHumanArmSurfaceLiftReading";
import type { ICrossing as IHumanArmTrajectoryOverlapCrossing } from "../human-arm-trajectory-overlap/ICrossing";
import type { ISwept as IHumanArmTrajectorySweepSwept } from "../human-arm-trajectory-sweep/ISwept";
import type { IHumanArmTrajectoryLimitsRead } from "../solver/IHumanArmTrajectoryLimitsRead";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import type { IPairsItemItem } from "./IPairsItemItem";
import type { IStepLimit } from "./IStepLimit";
import type { IWorst as IHumanArmTrajectoryModelWorst } from "./IWorst";

/**
 * An iterate's reading.
 */
export interface IEvaluation {
  /** Projected rates already computed for material witnesses on this grid. */
  materialRates?: IHumanArmTrajectoryKnotRates;
  /**
   * Each arm placed at each waypoint.
   */
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced[][];
  /**
   * Required duration ratios above one, indexed by the first station
   * of each speeding interval. Infinite when no finite clock suffices.
   */
  paceRatios: readonly number[] | undefined;
  /** Interval allowances used by both admission and its convex model. */
  steps: readonly IStepLimit[];
  /**
   * The objective.
   */
  objective: number;
  /**
   * The constraints' violations summed, millimetres.
   */
  violation: number;
  /**
   * The worst violation past its slack (`IWorst`).
   */
  worst: IHumanArmTrajectoryModelWorst;

  /**
   * The worst violation past its slack of every term but the speed: what the
   * path itself breaks, whatever its pace. A path whose `placement` is within
   * the tolerance fails at most its speed, which the same path over a longer
   * span meets (Hollerbach 1984).
   */
  placement: IHumanArmTrajectoryModelWorst;
  /**
   * Each arm's deepest probe pairs (`HumanArmTrajectoryPairs.deepest`) and
   * the body's corners in it (`embedded`) at each inner waypoint, as the
   * reading found them, which the convex model reads again at the same
   * iterate.
   */
  pairs: IPairsItemItem[][];
  /**
   * The one-sided clearance of each hand on a touched surface.
   */
  lifts: (IHumanArmSurfaceLiftReading | undefined)[][];
  /** Task and skin witnesses at each limited site, reused by its convex rows. */
  witnesses: IHumanArmTrajectoryLimitsRead[][][];
  /**
   * Each arm's probes' sweeps over each interval, by its first waypoint: the
   * collider probes' (`HumanArmTrajectorySweep.links`), as the reading found
   * them; none for a still configuration.
   */
  swept: IHumanArmTrajectorySweepSwept[][][];
  /** Original local chords only where a whole-curve material row was appended. */
  chords?: (IHumanArmTrajectorySweepSwept[] | undefined)[][];
  /**
   * The two arms' pairs with each other at each inner waypoint
   * (`HumanArmTrajectoryPairs.crossing`, read to `CUT`), as the reading found
   * them; no entry at a waypoint that is not solved for, and none for one
   * arm.
   */
  crossing: IHumanArmTrajectoryOverlapCrossing[][];
  /**
   * Whether each waypoint takes part in a violation past its slack and
   * `TOLERANCE`, the test a trajectory is refused by: the waypoint a site, a
   * limit or a pair is read at, and both ends of an interval whose step or
   * sweep is.
   */
  failing: boolean[];

  /** Which stations fail a placement, range or swept clearance check. */
  placementFailing: boolean[];

  /** Which stations touch an interval or placement that fails clearance. */
  obstructed: boolean[];
}
