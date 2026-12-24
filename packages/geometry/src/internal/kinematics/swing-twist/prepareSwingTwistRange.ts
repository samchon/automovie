import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieSwingTwistRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { dot } from "../../vectors/vector3";
import { prepareSwingTwistRegion } from "../swing-twist-region/prepareSwingTwistRegion";
import { HUMANOID_SWING_TWIST } from "./HUMANOID_SWING_TWIST";
import { swingTwistBasisOf } from "./swingTwistBasisOf";

/**
 * Prepare the range of a joint that swings and twists.
 *
 * @todo The measured border of a shoulder is found by the name of its bone.
 * This waits until the callers hand over the rig of the figure, which states
 * that border. The border is then read from the joint, and no name is compared
 * here or in `HUMANOID_SWING_TWIST`.
 */
export function prepareSwingTwistRange(
  bone: AutoMovieHumanoidBone,
  joint: IAutoMovieJointRotationFrame,
  constraint: IAutoMovieJointConstraint,
): IAutoMoviePreparedJointRotationFrame {
  const { axes, frame, swing } = joint;
  const canonical =
    HUMANOID_SWING_TWIST[BONE_INDEX[bone]];
  const shared = canonical?.axes === axes ? canonical : undefined;
  if (
    shared?.constraint === constraint &&
    shared.frame === frame &&
    (swing === undefined || swing === shared.swing)
  )
    return shared;
  const prepared = {
    axes,
    frame,
    swing: swing ?? shared?.swing ?? swingTwistBasisOf(axes),
  };
  if (
    canonical !== undefined &&
    (bone === "leftUpperArm" ||
    bone === "rightUpperArm")
  ) {
    const matches = (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
      dot(a, b) >= 1 - 32 * Number.EPSILON;
    const basis = canonical.swing;
    const known: boolean = matches(basis.a, prepared.swing.a)
      && matches(basis.f, prepared.swing.f)
      && matches(basis.u, prepared.swing.u);
    const sameDirection: boolean = sameShoulderDirectionLimit(
      constraint,
      canonical.constraint,
    );
    if (known && sameDirection)
      return { ...prepared, region: { ...canonical.region, constraint } };
    const narrowed: IAutoMovieSwingTwistRegion = prepareSwingTwistRegion(
      constraint,
      prepared,
    );
    if (!known) return { ...prepared, region: narrowed };
    // Explicit limits on a calibrated shoulder can narrow the anatomical chart.
    const src: Float64Array = narrowed.table;
    const canon: Float64Array = canonical.region.table;
    const len: number = src.length;
    const table: Float64Array = new Float64Array(len);
    let greatest: number = -Infinity;
    for (let ray: number = 0; ray < len; ++ray) {
      const a: number = src[ray]!;
      const b: number = canon[ray]!;
      const radius: number = a < b ? a : b;
      table[ray] = radius;
      if (radius > greatest) greatest = radius;
    }
    return {
      ...prepared,
      region: { constraint, table, greatest },
    };
  }
  const narrowed: IAutoMovieSwingTwistRegion = prepareSwingTwistRegion(
    constraint,
    prepared,
  );
  return {
    ...prepared,
    region: narrowed,
  };
}

/** Compare the authored quantities that bound the rest-relative direction. */
function sameShoulderDirectionLimit(
  given: IAutoMovieJointConstraint,
  canonical: IAutoMovieJointConstraint,
): boolean {
  const same = (
    a: IAutoMovieAngleRange | null,
    b: IAutoMovieAngleRange | null,
  ): boolean =>
    a === b || (a !== null && b !== null && a.min === b.min && a.max === b.max);
  return given.swingTwist !== null &&
    given.swingTwist !== undefined &&
    given.swingTwist.reach === canonical.swingTwist?.reach &&
    (given.swingDeg ?? null) === (canonical.swingDeg ?? null) &&
    same(given.flexion, canonical.flexion) &&
    same(given.abduction, canonical.abduction);
}
