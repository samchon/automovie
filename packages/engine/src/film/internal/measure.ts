import type { IAutoMovieShotContractSubjectReader } from "@automovie/interface";
import {
  IAutoMovieShotPredicate,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The scalar a predicate compares; throws when a reference does not resolve.
 */
export function prepareMeasure(
  reader: IAutoMovieShotContractSubjectReader,
  predicate: IAutoMovieShotPredicate,
): (t: number) => number {
  if (predicate.kind === "position") {
    const position: (t: number) => IAutoMovieVector3 = reader.prepareSpatial(predicate.subject);
    return (t: number): number => position(t)[predicate.axis];
  }
  if (predicate.kind === "distance") {
    const pair: (t: number) => [IAutoMovieVector3, IAutoMovieVector3] =
      reader.prepareSpatialPair(predicate.from, predicate.to);
    return (t: number): number => {
      const [from, to]: [IAutoMovieVector3, IAutoMovieVector3] = pair(t);
      return Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z);
    };
  }
  return reader.prepareJointAngle(predicate.actor, predicate.bone, predicate.axis);
}
