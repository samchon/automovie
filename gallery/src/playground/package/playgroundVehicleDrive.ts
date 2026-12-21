import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovement,
  IAutoMovieMotionTravelTrack,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";

/**
 * Drive a vehicle along an authored trajectory.
 *
 * The compiler resolves the vehicle and plans the route together, so a
 * trajectory the vehicle cannot follow, such as a bend tighter than its lock or its
 * lean allows, is refused before the take plays. Each film second reads the
 * plan's root as the vehicle's placement and its link travels as the
 * archetype's articulation state, every link being the articulation of its own
 * id. The ride's instants are the plan's: the trajectory's and those its vehicle
 * adds, such as a crank's top dead centres.
 *
 * @param model The vehicle archetype at rest.
 * @param trajectory The trajectory its root follows.
 * @param subject The placed subject named in a refusal.
 * @param travels Articulation keys on the film clock.
 * @returns The prepared ride or the trajectory or vehicle findings.
 */
export function playgroundVehicleDrive(
  model: ArchetypeRegistry.Model,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
  travels?: readonly IAutoMovieMotionTravelTrack[],
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  return playgroundVehicleDrive.ride(
    AutoMovieMotionVehicle.drive({
      model: playMovement.reference(subject),
      trajectory,
      travels,
    }),
    subject,
    [model.declaration],
    compiler,
  );
}

export namespace playgroundVehicleDrive {
  /** Play a declared vehicle as the shared ride sample. */
  export function ride(
    movement: IAutoMovieMotionMovement,
    subject: string,
    models: readonly IAutoMovieModelDeclaration[],
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
    const planned: ReturnType<typeof playMovement.rig> =
      PlaygroundConstraintRefusal.located(playMovement.rig(movement, { roots: models, compiler }), subject);
    if (!planned.success) return { ...planned, value: null };
    const plan: IAutoMovieMotionEntityPlan = planned.value;
    const value: ArchetypeRegistry.IRide = {
      movement,
      models,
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
