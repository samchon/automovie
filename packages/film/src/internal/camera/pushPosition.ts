import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieVector3,
} from "@automovie/interface";

// Godot 7c97c297793c spring_arm_3d.cpp:185–205, Jolt 7f019b736a52 ShapeCast.h:55–59.
/**
 * @reference [Godot](https://github.com/godotengine/godot): the camera's arm that
 * shortens at a hit
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the cast of a shape
 */
export function pushPosition(
  safe: IAutoMovieVector3, desired: IAutoMovieVector3, sweep: IAutoMovieCompilerFilm.ISweep,
): IAutoMovieVector3 | null {
  if (sweep.type === "clear") return desired;
  if (sweep.type !== "hit") return null;
  return AutoMovieGeometryVector3.addScaled(
    safe,
    AutoMovieGeometryVector3.subtract(desired, safe),
    sweep.safeFraction,
  );
}
