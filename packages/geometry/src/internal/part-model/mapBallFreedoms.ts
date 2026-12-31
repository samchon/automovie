import type {
  IAutoMovieRigFreedom,
  IAutoMovieRigJointBall,
} from "@automovie/interface";

/** Change what each coordinate of a ball may do, and keep its axes and its border. */
export function mapBallFreedoms(
  motion: IAutoMovieRigJointBall,
  change: (freedom: IAutoMovieRigFreedom, axis: "x" | "y" | "twist") => IAutoMovieRigFreedom,
): IAutoMovieRigJointBall {
  return {
    ...motion,
    x: change(motion.x, "x"),
    y: change(motion.y, "y"),
    twist: change(motion.twist, "twist"),
  };
}
