import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import type { ISweepPlanMotion } from "./ISweepPlanMotion";
import type { ISweepRoot } from "./ISweepRoot";
import { prepareBoxOverlaps } from "./prepareBoxOverlaps";
import { sweepFraction } from "./sweepFraction";

// Plan only. The opening reader owns the vertical overlap and supplies
// signed right-handed degrees about world +Y, or signed metres.
export function sweepPlanLeaf(
  ends: readonly [IAutoMovieVector3, IAutoMovieVector3],
  box: IAutoMoviePhysicalShapeBox, motion: ISweepPlanMotion,
): number | null {
  const overlaps: ReturnType<typeof prepareBoxOverlaps> = motion.type === "hinge" && motion.degrees !== 0
    ? prepareBoxOverlaps(
        { ...identity(), translation: motion.pivot },
        { unit: "deg", direction: { x: 0, y: 1, z: 0 } },
        0,
        motion.degrees,
      )
    : prepareBoxOverlaps(
        identity(),
        {
          unit: "m",
          direction: motion.type === "slide"
            ? motion.direction
            : { x: 0, y: 0, z: 0 },
        },
        0,
        motion.type === "slide" ? motion.metres : 0,
      );
  const root: ISweepRoot | null = overlaps(ends, box).next().value;
  return root && sweepFraction(root);
}
