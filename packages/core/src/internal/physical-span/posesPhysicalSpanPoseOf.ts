import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

/** Read the goals' poses by bone. */
export function posesPhysicalSpanPoseOf(
  goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
): Record<string, IAutoMovieRigidTransform> {
  return Object.fromEntries(
    Object.entries(goals).map(([bone, goal]) => [bone, goal.pose]),
  );
}
