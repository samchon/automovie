import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

import type { ICoursePhase } from "./ICoursePhase";
import type { ICourseSample } from "./ICourseSample";

/** Read a prepared ballistic arc in the vertical course plane. */
export function prepareFlight(
  reach: number,
  drop: number,
  across: number,
  up: number,
): ICoursePhase {
  const ay: number = -AutoMovieEngineGravity.STANDARD;
  const end: number = (2 * up) / -ay;
  const flight: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin: { x: reach, y: -drop, z: 0 },
      velocity: { x: across, y: up, z: 0 },
      gravity: AutoMovieEngineGravity.DOWN,
      radius: 0,
      end,
    });
  return {
    end,
    at: (t: number): ICourseSample => {
      const state: AutoMovieEngineMotionBallistic.IState = flight.at(t);
      return {
        x: state.position.x,
        y: state.position.y,
        vx: state.velocity.x,
        vy: state.velocity.y,
        ax: 0,
        ay,
      };
    },
  };
}
