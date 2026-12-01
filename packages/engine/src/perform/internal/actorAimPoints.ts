import type {
  IAutoMovieResumeActorSynthesisRuntime,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Lift known actors' placement points by their context eye height for lookAt
 * targets, one per staged node in their order. Other staged nodes and cameras
 * keep their borrowed placement points. Arm and locomotion targets use the
 * unlifted ones.
 */
export function actorAimPoints(
  staged: IAutoMovieResumeActorSynthesisRuntime.IResult,
): IAutoMovieResumeActorSynthesisRuntime.IResult {
  return staged.map(
    (
      one: IAutoMovieResumeActorSynthesisRuntime.IStaged,
    ): IAutoMovieResumeActorSynthesisRuntime.IStaged => {
      const point: IAutoMovieVector3 | null = one.position;
      const eyeHeight: number | undefined = one.context?.eyeHeight;
      if (point === null || eyeHeight === undefined) return one;
      return {
        ...one,
        position: { x: point.x, y: point.y + eyeHeight, z: point.z },
      };
    },
  );
}
