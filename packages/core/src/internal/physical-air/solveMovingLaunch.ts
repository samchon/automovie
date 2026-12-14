import type {
  IAutoMovieBallisticSolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import { prepareSolveBallisticLaunch } from "./prepareSolveBallisticLaunch";

/** Solve the launch that leads a moving target to where it will be. */
export function solveMovingLaunch(
  origin: IAutoMovieVector3,
  targetAt: (t: number) => IAutoMovieVector3,
  speed: number,
  gravity: IAutoMovieVector3,
  arc: "direct" | "high",
  iterations: number,
): IAutoMovieBallisticSolution | null {
  if (speed <= 0) return null;
  if (iterations < 1) return null;

  const initialTarget: IAutoMovieVector3 = targetAt(0);

  // Track the closest solve by fixed-point residual |hitTime − t|, not just the
  // last iterate: when the target outpaces the fixed point the iteration can
  // oscillate rather than settle, and the final guess need not be the nearest
  // one visited. Converged shots hit the `settled` early-out, where the last
  // iterate IS the minimum, so tracking only changes the un-settled tail.
  let t: number = length(subtract(initialTarget, origin)) / speed;
  const solve: (
    target: IAutoMovieVector3,
  ) => IAutoMovieBallisticSolution | null = prepareSolveBallisticLaunch(
    origin,
    speed,
    gravity,
    arc,
  );
  let best: IAutoMovieBallisticSolution | null = null;
  let bestResidual: number = Infinity;
  for (let i: number = 0; i < iterations; ++i) {
    const solution: IAutoMovieBallisticSolution | null = solve(targetAt(t));
    if (solution === null) return null; // out of range at this iterate
    const residual: number = Math.abs(solution.time - t);
    if (residual < bestResidual) {
      bestResidual = residual;
      best = solution;
    }
    if (residual < 1e-6) return best; // settled onto the meeting point
    t = solution.time;
  }
  return best; // capped without settling: the closest lead found
}
