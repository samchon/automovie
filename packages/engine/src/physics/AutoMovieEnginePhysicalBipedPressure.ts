import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEnginePhysicalIcpController } from "./AutoMovieEnginePhysicalIcpController";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";

/** What {@link AutoMovieEnginePhysicalBipedPressure} returns. */
export namespace AutoMovieEnginePhysicalBipedPressure {
  /**
   * The biped's centre of pressure and centroidal moment pivot this update,
   * from IHMC's capture-point feedback controller
   * (`AutoMovieEnginePhysicalIcpController`, Zulu's parameters) in the stance's
   * demand (`AutoMovieEnginePhysicalStanceDemand.demand`).
   *
   * The controller's inputs are IHMC's (`LinearMomentumRateControlModule
   * .computeICPController` l.540-571): the support polygon of the feet in
   * contact, their planted outlines joined; the plain capture point xi = c + v
   * / omega, the angular capture point being off by default
   * (`WalkingControllerParameters.useAngularCapturePointForFeedback`); and the
   * plan's capture point and rate, which the plan phase writes
   * (`physicalBalancePlan`): the authored motion's, the authored motion playing
   * the planner's role. A demand given no plan, as a recording made before the
   * plan existed, takes the authored centre of mass's capture point at rest.
   * Its pivot sets the linear momentum and its centre of pressure the support's
   * moment about it; the trunk's servo is left to the root task's spin row, as
   * IHMC leaves the chest to the whole-body solve.
   *
   * Points are mapped to the controller's frame as (world x, world z), which a
   * rotation and reflection of the floor leave valid: the controller's tasks
   * are symmetric and its rows are built from a hull in the same coordinates.
   *
   * @param prepared The controller's update period, seconds, and the floor's
   *   height.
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
    const update: (
      input: AutoMovieEnginePhysicalIcpController.IInput,
    ) => AutoMovieEnginePhysicalIcpController.IResult =
      AutoMovieEnginePhysicalIcpController.prepareUpdate({ dt: prepared.dt });
    function map(
      p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    ): AutoMovieEnginePhysicalPlanarPolygon.IPoint {
      return {
        x: p.x,
        y: p.z,
      };
    }
    return (input: IInput): IResult => {
      const support: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
        input.outlines.flatMap(
          (outline: readonly IAutoMovieVector3[]): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =>
            outline.map(map),
        ),
      );
      const result: AutoMovieEnginePhysicalIcpController.IResult =
      update({
        state: input.state,
        support,
        desired: input.desired
          ? map(input.desired.position)
          : {
              x:
                input.authored.center.x + input.authored.velocity.x / input.omega,
              y:
                input.authored.center.z + input.authored.velocity.z / input.omega,
            },
        desiredVelocity: input.desired
          ? map(input.desired.velocity)
          : { x: 0, y: 0 },
        capture: {
          x: input.center.x + input.velocity.x / input.omega,
          y: input.center.z + input.velocity.z / input.omega,
        },
        center: map(input.center),
        omega: input.omega,
      });
      return {
        pressure: { x: result.cop.x, y: prepared.floor, z: result.cop.y },
        pivot: { x: result.cmp.x, y: prepared.floor, z: result.cmp.y },
        converged: result.converged,
        state: result.state,
      };
    };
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
     * The plan's capture point and rate, world x and z. Absent, the authored
     * centre of mass's capture point at rest stands in.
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
