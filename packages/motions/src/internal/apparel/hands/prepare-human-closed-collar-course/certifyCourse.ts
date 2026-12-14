import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { wardrobeFinding } from "../wardrobeFinding";

/** The engine's convex cast is exact over a straight span with fixed rotation. */
export function certifyCourse(
  shapes: readonly IAutoMoviePhysicalShape[],
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  route: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform, IAutoMovieRigidTransform],
  garment: string,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
  const floor: number = -AutoMovieCoreFilmTolerance.RIGID;
  const gap: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk(floor);
  const obstacles: readonly AutoMovieCorePhysicsGjkTypes.ISolid[] =
    colliders.flatMap(({ pose, shapes }) =>
      shapes.map((shape) =>
        AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      ),
    );
  for (const shape of shapes) {
    const read: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape);
    const [a, b, c]: AutoMovieCorePhysicsGjkTypes.ISolid[] = route.map(read);
    for (const sweep of [
      AutoMovieCorePhysics.physicalShapeGjkCast(a!, b!, 0),
      AutoMovieCorePhysics.physicalShapeGjkCast(b!, c!, 0),
    ])
      if (obstacles.some((other) => gap(sweep, other).lower < floor))
        return refuseHumanMotion(wardrobeFinding("reach", garment, "the collar rim cannot clear the displayed head or upper torso along the straight route"));
  }
  return undefined;
}
