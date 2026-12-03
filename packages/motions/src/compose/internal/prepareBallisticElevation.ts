import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prepare the drag-free range equation for a prescribed launch elevation. */
export function prepareBallisticElevation(
  degrees: number,
): (
  release: IAutoMovieVector3,
  target: IAutoMovieVector3,
) => IAutoMovieVector3 | undefined {
  const angle: number = (degrees * Math.PI) / 180;
  const tangent: number = Math.tan(angle);
  const cosine: number = Math.cos(angle);
  const sine: number = Math.sin(angle);
  const square: number = 2 * cosine ** 2;
  return (
    release: IAutoMovieVector3,
    target: IAutoMovieVector3,
  ): IAutoMovieVector3 | undefined => {
    const dx: number = target.x - release.x;
    const dz: number = target.z - release.z;
    const d: number = Math.hypot(dx, dz);
    const lift: number = d * tangent - (target.y - release.y);
    if (d <= 1e-6 || lift <= 0) return undefined;
    const speed: number = Math.sqrt(
      (AutoMovieEngineGravity.STANDARD * d * d) / (square * lift),
    );
    return {
      x: (dx / d) * speed * cosine,
      y: speed * sine,
      z: (dz / d) * speed * cosine,
    };
  };
}
