import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { raisedWitness } from "./raisedWitness";
import { refuse } from "./refuse";

/** The fixed-attitude linear lift sweeps each convex part along one chord. */
export function certifyLift(
  prop: string,
  shapes: readonly IAutoMoviePhysicalShape[],
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  seated: IAutoMovieRigidTransform,
  raised: IAutoMovieRigidTransform,
  upward: IAutoMovieVector3,
): ReturnType<typeof refuse> | undefined {
  // The engine's convex cast uses both endpoints of the solid's support hull.
  // Minimum-jerk timing only changes how fast the shell follows that chord.
  const floor: number = -AutoMovieCoreFilmTolerance.RIGID;
  const distance: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk(floor);
  const separates: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk(0);
  const body: readonly AutoMovieCorePhysicsGjkTypes.ISolid[] =
    colliders.flatMap(({ pose, shapes }) =>
      shapes.map((shape): AutoMovieCorePhysicsGjkTypes.ISolid =>
        AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      ),
    );
  for (const shape of shapes) {
    const place: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape);
    const swept: AutoMovieCorePhysicsGjkTypes.ISolid =
      AutoMovieCorePhysics.physicalShapeGjkCast(
        place(seated),
        place(raised),
        0,
      );
    let witness: AutoMovieCorePhysicsGjkTypes.ISolid | undefined;
    for (const obstacle of body) {
      const bound: AutoMovieCorePhysicsGjkTypes.IBound = distance(
        swept,
        obstacle,
      );
      if (bound.lower >= floor) continue;
      if (bound.upper >= floor) {
        if (witness === undefined) witness = raisedWitness(swept, upward);
        if (separates(witness, obstacle, upward).lower > 0) continue;
      }
      return refuse(
        "reach",
        "prop",
        prop,
        "the shell intersects the displayed head or upper body during the lift",
      );
    }
  }
  return undefined;
}
