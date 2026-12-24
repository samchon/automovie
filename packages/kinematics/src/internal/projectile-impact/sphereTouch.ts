import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";

export function sphereTouch(
  sample: Reader.ISample,
  row: Reader.IAction,
  point: NonNullable<IStrikeLocator["point"]>,
  frame: Frame,
  sphere: Launch.ISphere,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  let tolerance: number | undefined;
  for (const { key, unit, source, value } of row.defaults) {
    if (key !== "contact.touch") continue;
    if (
      source.type === "provisional" ||
      !(source.type === "cited" ? source.citation : source.formula).trim()
    )
      return motionFailure("motion.impact", "service", key, "a sourced touch tolerance",
        "The contact distance has no measurement or derivation.", [key]);
    if (
      unit !== "m" ||
      typeof value !== "number" ||
      !(value >= 0 &&
      value < Infinity)
    )
      return motionFailure("motion.impact", "range", key, "a nonnegative distance in metres",
        "The contact distance cannot be applied to the sphere.", [key]);
    if (tolerance !== undefined && tolerance !== value)
      return motionFailure("motion.impact", "conflict", key, "one touch tolerance",
        "The action specifies different contact distances.", [key]);
    tolerance = value;
  }
  const actor: Reader.ISubject | undefined = sample.performers.find(
    (item) => item.id === row.performer,
  );
  const joint: IAutoMovieResolvedBone | undefined = actor?.bones?.[Index[point.bone]];
  if (!actor || !joint) return motionFailure("motion.impact", "reference", point.bone,
    "the fitted striking joint", "The selected material point has no displayed frame.", ["effector"]);

  // Drake a09e1934 math/rigid_transform.h:809-817, math/test/rigid_transform_test.cc:449-486.
  // Include the terminal offset after all writers have posed the chain.
  const world: Frame = Rigid.prepareCompose(actor.root)(Rigid.bone(joint));
  const surface: Vector = Rigid.preparePoint(world)(point.frame.position);
  const centre: Vector = Rigid.preparePoint(frame)(sphere.centre);
  const radius: number = sphere.radius;
  // Drake a09e1934 geometry/proximity/distance_to_point_callback.cc:19-55,
  // geometry/proximity/test/distance_to_point_callback_test.cc:533-563.
  // Compare |surface - centre|² to (radius ± tolerance)² on the displayed
  // coordinates. Expanding both squares avoids rounding either boundary.
  const terms: number[][] = [];
  for (const axis of ["x", "y", "z"] as const) {
    const a: number = surface[axis];
    const b: number = centre[axis];
    if (!(Math.max(Math.abs(a), Math.abs(b)) < Infinity))
      return motionFailure("motion.impact", "range", axis, "representable displayed positions",
        "The contact exceeds the coordinate range.", ["contact"]);
    terms.push([a, a], [-2, a, b], [b, b]);
  }
  // Use the metre-scale allowance for two rigid products from
  // prepareGoals.test.ts (bf34c2067b). An explicit zero stays exact.
  const limit: number = tolerance ?? 32 * Number.EPSILON * Math.max(1, radius);
  terms.push([-radius, radius], [-limit, limit]);
  type Sign = ReturnType<typeof Binary.binary64SumProductsSign>;
  const outside: Sign = Binary.binary64SumProductsSign([
    ...terms,
    [-2, radius, limit],
  ]);
  const inside: Sign = limit === 0
    ? outside
    : Binary.binary64SumProductsSign([...terms, [2, radius, limit]]);
  if (
    (outside === 0 ||
    outside === -1) &&
    (limit >= radius ||
    inside === 0 ||
    inside === 1)
  )
    return { success: true, value: null };
  const gap: number = Math.hypot(surface.x - centre.x, surface.y - centre.y, surface.z - centre.z) -
    radius;
  return motionFailure(
    "motion.impact",
    "reach",
    gap < Infinity ? gap : null,
    `a sphere surface within ${limit} m of the displayed effector`,
    "The striking point misses or penetrates the ball at impact.",
    ["contact"],
  );
}
