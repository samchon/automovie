import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * The trajectory state at a second, continued past its end at its final velocity:
 * a horse at speed at the last mark runs on, so a footfall after the end
 * lands where the run carries it; a trajectory ending at a halt stays where it
 * stopped.
 * Parameter plan: The trajectory plan.
 * Parameter t: The film second.
 * Returns: The state.
 */
export function onwardQuadrupedHoofTrack(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  t: number,
): AutoMovieArchetypeTrajectory.IState {
  if (t <= plan.end) return plan.at(t);
  const last: AutoMovieArchetypeTrajectory.IState = plan.at(plan.end);
  const over: number = (t - plan.end) * last.speed;
  if (over <= 0) return last;
  return {
    ...last,
    progress: last.progress + over,
    distance: last.distance + over,
    placement: {
      ...last.placement,
      translation: AutoMovieEngineVector3.add(
        last.placement.translation,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(last.placement.rotation, {
            x: 0,
            y: 0,
            z: 1,
          }),
          over,
        ),
      ),
    },
  };
}
