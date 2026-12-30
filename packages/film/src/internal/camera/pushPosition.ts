import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Shorten the camera arm from `safe` toward `desired` by the sweep's safe fraction.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the camera's arm that
 * shortens at a hit
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the cast of a shape
 */
export function pushPosition(
  safe: IAutoMovieVector3, desired: IAutoMovieVector3, sweep: IAutoMovieCompilerFilm.ISweep,
): IAutoMovieVector3 | null {
  if (sweep.type === "clear") return desired;
  if (sweep.type !== "hit") return null;
  // An unresolved origin supplies no certified position for the camera.
  if (sweep.undecided && sweep.unsafeFraction === 0) return null;
  return AutoMovieGeometryVector3.addScaled(
    safe,
    AutoMovieGeometryVector3.subtract(desired, safe),
    sweep.safeFraction,
  );
}
