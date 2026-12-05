import type {
  IAutoMovieResumeActorSynthesisRuntime,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Lift the selected actor's placement point by its eye height for lookAt.
 * Staged nodes without a context keep their borrowed placement point.
 */
export function actorAimPoint(
  entry: IAutoMovieResumeActorSynthesisRuntime.IStaged,
): IAutoMovieVector3 | null {
  const point: IAutoMovieVector3 | null = entry.position;
  const eyeHeight: number | undefined = entry.context?.eyeHeight;
  return point === null || eyeHeight === undefined
    ? point
    : { x: point.x, y: point.y + eyeHeight, z: point.z };
}
