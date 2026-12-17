import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import type { AutoMovieCoreMotionPlantedSpring } from "../../motion/retarget/AutoMovieCoreMotionPlantedSpring";
import { advance } from "./advance";

/** Square the quadratic step's radius and solve for the unloaded length. */
export function release(
  from: AutoMovieCoreMotionPlantedSpring.ISample,
  to: AutoMovieCoreMotionPlantedSpring.ISample,
  length: number,
  chord: number,
): AutoMovieCoreMotionPlantedSpring.ISample {
  const h: number = to.time - from.time;
  const x: number = from.position.forward;
  const y: number = from.position.up;
  const dx: number = from.velocity.forward * h;
  const dy: number = from.velocity.up * h;
  const ax: number = 0.5 * from.acceleration.forward * h * h;
  const ay: number = 0.5 * from.acceleration.up * h * h;
  const roots: number[] = AutoMovieCoreMath.polynomialUnitRoots([
    (chord - length) * (chord + length),
    2 * (x * dx + y * dy),
    dx * dx + dy * dy + 2 * (x * ax + y * ay),
    2 * (dx * ax + dy * ay),
    ax * ax + ay * ay,
  ]);
  // The caller supplies a bracket. At a root rounded onto its end, use that key.
  return roots.length === 0 ? to : advance(from, from.time + h * roots[0]!);
}
