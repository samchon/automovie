import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A bar's lower end along its local -Y, model metres: the neck's root. A
 * sphere or plane has no height and roots at its centre.
 * @param parts The model's parts.
 * @param id The id of a placed part.
 * @returns The root point.
 */
export function rootQuadrupedLamenessArchetype(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IAutoMovieVector3 {
  const part: IAutoMovieModelPart = parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  )!;
  const half: number =
    part.geometry.type === "primitive" &&
    part.geometry.shape.type !== "sphere" &&
    part.geometry.shape.type !== "plane"
      ? part.geometry.shape.height / 2
      : 0;
  return AutoMovieEngineVector3.add(
    part.transform!.translation,
    AutoMovieEngineQuaternion.rotateVector(part.transform!.rotation, {
      x: 0,
      y: -half,
      z: 0,
    }),
  );
}
