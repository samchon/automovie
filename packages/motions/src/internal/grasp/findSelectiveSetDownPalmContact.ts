import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bisectGripExterior } from "./bisectGripExterior";

/**
 * The box moved along the palm's normal from `origin` until it just touches
 * the palm's solid: bisected within a hand's length either side, the first
 * place outside the palm kept.
 */
export function findSelectiveSetDownPalmContact(
  origin: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  shape: IAutoMoviePhysicalShapeBox,
  palm: IAutoMovieMotionHumanColliders.IFramed,
  length: number,
): IAutoMovieRigidTransform | undefined {
  const pairs: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
  >[] = palm.shapes.map((part) =>
    AutoMovieEnginePhysics.preparePhysicalShapePairDistance(part, shape),
  );
  function at(distance: number): IAutoMovieRigidTransform {
    return {
      rotation: origin.rotation,
      position: AutoMovieEngineVector3.addScaled(
        origin.position,
        normal,
        distance,
      ),
    };
  }
  function gapAt(distance: number): number {
    const frame: IAutoMovieRigidTransform = at(distance);
    let least: number = Infinity;
    for (const pair of pairs) least = Math.min(least, pair(palm.pose, frame));
    return least;
  }
  let inside: number = -length;
  const outside: number = length;
  if (gapAt(inside) > 0) inside = 0;
  if (gapAt(inside) > 0 || gapAt(outside) <= 0) return undefined;
  return at(
    bisectGripExterior((distance) => gapAt(distance) <= 0, inside, outside),
  );
}
