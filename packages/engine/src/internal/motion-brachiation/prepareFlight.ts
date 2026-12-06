import { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import { GRAVITY_DOWN } from "../physical-gravity/GRAVITY_DOWN";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";

import type { ICoursePhase } from "./ICoursePhase";
import type { ICourseSample } from "./ICourseSample";

/** Read a prepared ballistic arc in the vertical course plane. */
export function prepareFlight(
  reach: number,
  drop: number,
  across: number,
  up: number,
): ICoursePhase {
  const ay: number = -STANDARD_GRAVITY;
  const end: number = (2 * up) / -ay;
  const flight: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin: { x: reach, y: -drop, z: 0 },
      velocity: { x: across, y: up, z: 0 },
      gravity: GRAVITY_DOWN,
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
