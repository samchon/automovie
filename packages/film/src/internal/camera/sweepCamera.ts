import type {
  IAutoMovieCompilerFilm,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

export function sweepCamera(input: {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly radius: number;
  readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
}): IAutoMovieCompilerFilm.ISweep {
  const hit: ReturnType<typeof AutoMoviePhysicsClearance.sweep> =
    AutoMoviePhysicsClearance.sweep(
      input.from,
      input.to,
      input.radius,
      input.shapes,
    );
  if (hit.type === "clear") return hit;
  if (hit.type === "uncertain")
    return { type: "uncertain", interval: hit.interval, reason: hit.reason };
  const obstacle: string = hit.ids[0]!;
  return hit.safe === null ? { type: "initial-overlap", obstacle } :
    { type: "hit", obstacle, safeFraction: hit.safe, unsafeFraction: hit.hit };
}
