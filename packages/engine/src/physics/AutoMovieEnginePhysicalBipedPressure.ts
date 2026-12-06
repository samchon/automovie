import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalIcpController } from "./AutoMovieEnginePhysicalIcpController";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalBipedPressureCompute } from "../internal/physical-biped-pressure/preparePhysicalBipedPressureCompute";

/** What {@link AutoMovieEnginePhysicalBipedPressure} returns. */
export namespace AutoMovieEnginePhysicalBipedPressure {
  /**
   * Prepare the biped's centre of pressure and moment pivot per update.
   *
   * IHMC's capture-point feedback controller with Zulu's parameters reads
   * IHMC's inputs (`computeICPController` l.540-571): the joined planted
   * outlines, the plain capture point `ξ = c + v / ω`, and the plan's capture
   * point and rate. Without a plan, the authored centre of mass's capture
   * point at rest stands in. The pivot sets the linear momentum; the trunk is
   * left to the root task's spin row. Points map to the controller frame as
   * (world x, world z), valid under the floor's rotations and reflections.
   *
   * @param prepared The update period, seconds, and the floor's height.
   * @param prepared The controller's update period, seconds, and the floor's
   *   height.
   * @returns The update from the controller state, outlines, plan, authored
   *   and actual centre of mass and pendulum rate to the centre of pressure,
   *   pivot, solve flag and next state.
   * @returns The update: from the controller's state, the planted stance feet's
   *   outlines, world metres, the plan's capture point and rate, world x and z,
   *   if any, the authored centre of mass and velocity, the actual centre of
   *   mass and its velocity and the pendulum's rate, per second, the centre of
   *   pressure and pivot on the floor, world metres,
   *   whether the program was solved, and the controller's next state.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (input: IInput) => IResult {
    return preparePhysicalBipedPressureCompute(prepared);
  }

  /** What every update shares. */
  export interface IPrepareInput {
    /** The controller's update period, seconds. */
    dt: number;

    /** The floor's height, world metres. */
    floor: number;
  }

  /** One update's controller state, support, plan and centre of mass. */
  export interface IInput {
    /** The controller's state from the previous update. */
    state: AutoMovieEnginePhysicalIcpController.IState;

    /** Each planted stance foot's contact outline, world metres. */
    outlines: readonly (readonly IAutoMovieVector3[])[];

    /**
     * The plan's capture point and rate, world x and z.
     *
     * Absent, the authored centre of mass's capture point at rest stands in.
     */
    desired?: IDesired;

    /** The authored centre of mass and its velocity, world metres. */
    authored: IAuthored;

    /** The actual centre of mass, world metres. */
    center: IAutoMovieVector3;

    /** The actual centre of mass's velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** The pendulum's natural rate, per second. */
    omega: number;
  }

  /** The plan's capture point and its rate. */
  export interface IDesired {
    /** The planned capture point, world metres. */
    position: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The planned capture point's rate, metres per second. */
    velocity: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The authored motion's centre of mass. */
  export interface IAuthored {
    /** The authored centre of mass, world metres. */
    center: IAutoMovieVector3;

    /** The authored centre of mass's velocity, metres per second. */
    velocity: IAutoMovieVector3;
  }

  /** The controller's command and next state. */
  export interface IResult {
    /** The commanded centre of pressure, world metres, on the floor. */
    pressure: IAutoMovieVector3;

    /** The commanded centroidal moment pivot, world metres, on the floor. */
    pivot: IAutoMovieVector3;

    /** Whether the controller's program was solved this update. */
    converged: boolean;

    /** The controller's next state. */
    state: AutoMovieEnginePhysicalIcpController.IState;
  }
}
