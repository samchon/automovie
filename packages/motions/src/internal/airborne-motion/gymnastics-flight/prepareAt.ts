import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The centre of a drag-free flight at a second of it.
 * Parameter from: The centre at launch, world metres.
 * Parameter velocity: The launch velocity, m/s.
 * Parameter t: Seconds since the launch.
 * Returns: World metres.
 */
export function prepareAt(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  const fall: number = 0.5 * AutoMovieEngineGravity.STANDARD;
  return (t: number): IAutoMovieVector3 => ({
    x: from.x + velocity.x * t,
    y: from.y + velocity.y * t - fall * t * t,
    z: from.z + velocity.z * t,
  });
}
