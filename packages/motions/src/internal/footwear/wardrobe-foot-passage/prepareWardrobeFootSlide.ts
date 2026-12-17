import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WARDROBE_FOOT_AIR } from "../WARDROBE_FOOT_AIR";

/** Fit the lateral approach to the fixed plant, keeping a full opening clear. */
export function prepareWardrobeFootSlide(
  shapes: readonly IAutoMoviePhysicalShape[],
  plant: readonly IAutoMovieMotionHumanColliders.IFramed[],
): (
  seated: IAutoMovieRigidTransform,
  outward: IAutoMovieVector3,
  width: number,
  hovering: () => readonly IAutoMovieMotionHumanColliders.IFramed[],
) => IAutoMovieRigidTransform | undefined {
  const read = AutoMovieCorePhysics.preparePhysicalShapeGjkSolid;
  const shell = shapes.map(read);
  const obstacles = plant.flatMap(({ pose, shapes }) =>
    shapes.map((shape) => read(shape)(pose)),
  );
  const gap = AutoMovieCorePhysics.preparePhysicalShapeGjk(0);
  const air = AutoMovieCorePhysics.preparePhysicalShapeGjk(WARDROBE_FOOT_AIR);
  return (seated, outward, width, hovering) => {
    const at = (span: number): IAutoMovieRigidTransform => ({
      position: AutoMovieCoreVector3.addScaled(seated.position, outward, span),
      rotation: seated.rotation,
    });
    const high: number = width + WARDROBE_FOOT_AIR;
    const requested: IAutoMovieRigidTransform = at(high);
    // The convex cast is exact for each straight, fixed-attitude slide.
    // Every shorter cast is a subset. Only pairs unresolved on the full
    // slide can constrain the shorter one.
    const checks: ((pose: IAutoMovieRigidTransform) => boolean)[] = [];
    for (const solid of shell) {
      const start = solid(seated);
      const cast = (
        pose: IAutoMovieRigidTransform,
      ): AutoMovieCorePhysicsGjkTypes.ISolid =>
        AutoMovieCorePhysics.physicalShapeGjkCast(start, solid(pose), 0);
      const full = cast(requested);
      const near = obstacles.filter((other) => gap(full, other).lower < 0);
      if (near.length !== 0)
        checks.push((pose) => {
          const swept = cast(pose);
          return near.every((other) => gap(swept, other).lower >= 0);
        });
    }
    if (checks.length === 0) return requested;
    const clear = (pose: IAutoMovieRigidTransform): boolean =>
      checks.every((check) => check(pose));
    let beside: IAutoMovieRigidTransform = at(width);
    if (!clear(beside)) return undefined;
    AutoMovieCoreMath.bracketedBisection(
      (span) => {
        const candidate: IAutoMovieRigidTransform = at(span);
        if (!clear(candidate)) return false;
        beside = candidate;
        return true;
      },
      width,
      high,
      AutoMovieCoreFilmTolerance.REFINEMENT,
      "lower",
    );
    // Preserve the working foot's actual rim clearance when the distance
    // between the two openings had to shrink.
    const foot = hovering().flatMap(({ pose, shapes }) =>
      shapes.map((shape) => read(shape)(pose)),
    );
    for (const solid of shell) {
      const placed = solid(beside);
      if (foot.some((other) => air(placed, other).lower < WARDROBE_FOOT_AIR))
        return undefined;
    }
    return beside;
  };
}
