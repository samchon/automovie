import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReflectedHullResult as IHumanArmMirrorReflectedHullResult } from "./IReflectedHullResult";
import type { IShapes } from "./IShapes";
import { flipped as humanArmMirrorFlipped } from "./flipped";

/**
 * A hull shape's points mirrored with its hull, which is mirrored too.
 */
export function reflectedHull(
  shape: Extract<IShapes[number], { kind: "hull" }>,
): IHumanArmMirrorReflectedHullResult {
  const points: IAutoMovieVector3[] = humanArmMirrorFlipped(shape.points);
  return shape.hull === undefined
    ? { points }
    : {
        points,
        hull: AutoMovieEnginePhysicalHullFaces.mirrorHull(points, shape.hull),
      };
}
