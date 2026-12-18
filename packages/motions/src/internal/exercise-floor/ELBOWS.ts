import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFitGoals,
} from "@automovie/interface";

/** A push-up's lowest key: both elbows at a right angle. */
export const ELBOWS: readonly IAutoMovieMotionHumanFitGoals.IAngle[] = (
  ["left", "right"] as const
).map(
  (side: AutoMovieHumanSide): IAutoMovieMotionHumanFitGoals.IAngle => ({
    points: [
      [{ bone: `${side}UpperArm` }],
      [{ bone: `${side}LowerArm` }],
      [{ bone: `${side}Hand` }],
    ],
    degrees: { type: "exact", value: 90 },
  }),
);
