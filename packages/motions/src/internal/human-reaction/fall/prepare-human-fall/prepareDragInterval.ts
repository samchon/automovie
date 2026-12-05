import { AutoMovieEngineMotionTrajectory, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import type { IState as IPrepareHumanFallState } from "./IState";
import type { IDescent as IPrepareHumanFallDescent } from "./IDescent";
import { GRAVITY as PREPARE_HUMAN_FALL_GRAVITY } from "./GRAVITY";

/** Integrate changing drag or a velocity that is off the vertical. */
export function prepareDragInterval(
  launch: IPrepareHumanFallState,
  end: number,
  drag: (t: number) => number,
): IPrepareHumanFallDescent["at"] {
  const { x, y, z } = launch.velocity;
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      start: 0,
      end,
      x0: [0, 0, 0, x, y, z],
      tolerance: {
        relative: 0,
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT / 100,
      },
      f: (t: number, state: readonly number[]): IAutoMovieIntegrateMotionTrajectory.IRate => {
        const vx: number = state[3]!;
        const vy: number = state[4]!;
        const vz: number = state[5]!;
        const scale: number = drag(t) * Math.hypot(vx, vy, vz);
        return {
          dx: [vx, vy, vz, -scale * vx, -PREPARE_HUMAN_FALL_GRAVITY - scale * vy, -scale * vz],
        };
      },
    });
  return (t: number): IPrepareHumanFallState => {
    const a: readonly number[] = trajectory.at(t).x;
    return {
      position: {
        x: launch.position.x + a[0]!,
        y: launch.position.y + a[1]!,
        z: launch.position.z + a[2]!,
      },
      velocity: { x: a[3]!, y: a[4]!, z: a[5]! },
    };
  };
}
