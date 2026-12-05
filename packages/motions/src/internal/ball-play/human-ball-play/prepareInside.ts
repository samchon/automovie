import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBallPlay, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether a point on the gate plane lies inside the gate's region.
 */
export function prepareInside(
  gate: IAutoMovieMotionHumanBallPlay.IGate,
): (at: IAutoMovieVector3) => boolean {
  if (gate.kind === "disc") {
    const radiusSquared: number = gate.radius ** 2 + 1e-12;
    return (at: IAutoMovieVector3): boolean => {
      const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at,
        gate.centre,
      );
      const along: number = AutoMovieEngineVector3.dot(local, gate.normal);
      return (
        AutoMovieEngineVector3.length(local) ** 2 - along ** 2 <=
        radiusSquared
      );
    };
  }
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    gate.up,
    gate.normal,
  );
  return (at: IAutoMovieVector3): boolean => {
    const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at,
      gate.centre,
    );
    return (
      Math.abs(AutoMovieEngineVector3.dot(local, across)) <= gate.halfWidth &&
      Math.abs(AutoMovieEngineVector3.dot(local, gate.up)) <= gate.halfHeight
    );
  };
}
