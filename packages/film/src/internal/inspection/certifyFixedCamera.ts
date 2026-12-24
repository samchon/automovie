import type {
  IAutoMovieCompilerVerdict,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

export function certifyFixedCamera(input: {
  readonly position: IAutoMovieVector3;
  readonly start: number;
  readonly end: number;
  readonly radius: number;
  readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
}): readonly IAutoMovieCompilerVerdict[] {
  const { start, end, position, radius } = input;
  return input.obstacles.map(
    (shape: IAutoMovieEnvironmentCollisionShape): IAutoMovieCompilerVerdict => {
      const separation: number | null = AutoMoviePhysicsClearance.point(
        position,
        shape,
      );
      return AutoMoviePhysicsClearance.certify(
        start,
        end,
        0,
        0,
        radius,
        0,
        () => separation,
      );
    },
  );
}
