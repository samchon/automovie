import {
  AutoMovieCoreEntity,
  AutoMovieCoreMotionTrajectoryPlanner,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementSurface,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieVehicle,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";

/**
 * Drive a vehicle archetype along a trajectory by the vehicle law
 * (`AutoMovieMotionVehicle.drive`) over the archetype's entity
 * (`AutoMovieCoreEntity.fromModel`), as the playground's ride reader.
 *
 * The trajectory is planned by the engine (`AutoMovieCoreMotionTrajectoryPlanner`), so a
 * trajectory the vehicle cannot follow, such as a bend tighter than its lock or its
 * lean allows, is refused before the take plays. Each film second reads the
 * plan's root as the vehicle's placement and its link travels as the
 * archetype's articulation state, every link being the articulation of its own
 * id. The ride's instants are the plan's: the trajectory's and those its vehicle
 * adds, such as a crank's top dead centres.
 *
 * @param model The vehicle archetype at rest.
 * @param vehicle Its vehicle sheet, such as `AutoMovieArchetypeCar.vehicle`'s.
 * @param trajectory The trajectory its root follows.
 * @param subject The placed subject named in a refusal.
 * @param surface The carrier's moving support surface, when authored.
 * @returns The prepared ride or the trajectory or vehicle findings.
 */
export function playgroundVehicleDrive(
  model: IAutoMovieModel,
  vehicle: IAutoMovieVehicle,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
  surface?: IAutoMovieMotionMovementSurface,
):IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  const route = PlaygroundConstraintRefusal.located(
    AutoMovieCoreMotionTrajectoryPlanner.plan(trajectory),
    subject,
  );
  if (!route.success) return { ...route, value: null };
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(model);
  const ridden = playgroundVehicleDrive.ride(
    AutoMovieMotionVehicle.drive({
      entity,
      vehicle,
      trajectory: route.value,
      ...(surface === undefined ? {} : { surface }),
    }),
    subject,
  );
  return { ...ridden, warnings: [...(route.warnings ?? []), ...(ridden.warnings ?? [])] };
}

export namespace playgroundVehicleDrive {
  /** Play a declared vehicle as the shared ride sample. */
  export function ride(
    movement: IAutoMovieMotionMovement,
    subject: string,
  ): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
    const planned: ReturnType<typeof playMovement.rig> =
      PlaygroundConstraintRefusal.located(playMovement.rig(movement), subject);
    if (!planned.success) return { ...planned, value: null };
    const plan: IAutoMovieMotionEntityPlan = planned.value;
    const value: ArchetypeRegistry.IRide = {
      movement,
      at: (seconds: number): ArchetypeRegistry.ISample => {
        const pose: IAutoMovieMotionPose<string> = plan.pose(seconds);
        return {
          placement: {
            translation: pose.root.position,
            rotation: pose.root.rotation,
            scale: { x: 1, y: 1, z: 1 },
          },
          state: pose.travels,
        };
      },
      instants: plan.instants.map(({ name, time }) => ({ label: name, seconds: time })),
    };
    return { ...planned, value };
  }
}
