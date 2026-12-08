import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/**
 * The original caliper-frame construction clock, with no anatomical
 * interpretation.
 */
export function readHumanF1RootPolarPhase(frame: IAutoMovieLoftSectionFrame, point: AutoMovieVector3Tuple): number {
  const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    point,
    frame.origin,
  );
  const u: number = AutoMovieEngineSolidVector.dot(q, frame.u);
  const v: number = AutoMovieEngineSolidVector.dot(q, frame.v);
  if (Math.abs(u) === Infinity || Math.abs(v) === Infinity || u * u + v * v <= 0)
    throw new Error("original caliper polar binding is singular");
  return Math.atan2(v, u);
}
