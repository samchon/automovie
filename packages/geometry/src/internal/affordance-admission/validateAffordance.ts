import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryAffordanceAdmissionOperations } from "../../operations/AutoMovieGeometryAffordanceAdmissionOperations";
import { validateTransformScalars } from "../model-validation/validateTransformScalars";
import { DIMENSIONS } from "./DIMENSIONS";
import { validateOutline } from "./validateOutline";

const prepareConvexHull2D = AutoMovieGeometryMath.prepareConvexHull2D;
const REVERSIBLE = AutoMovieGeometryAffordanceAdmissionOperations.REVERSIBLE;

/**
 * Admit a frame, require every optional dimension present to be positive,
 * admit a surface's drawable outline, then require stack-top extent plan
 * points to span area or point-like kinds to have null extent.
 *
 * A joint that moves both ways may stand at one end of its run, with nothing
 * left one way. Only an empty run is refused, as `mjCJoint::Compile` of MuJoCo
 * `da8449a12f` (`src/user/user_objects.cc`) refuses `range[0] >= range[1]` of a
 * limited hinge or slider.
 *
 * A `cavity` states its width, depth, height and retention, and its gate where
 * the closed gate is what keeps a load in.
 *
 * An `outline` belongs to a `surface` with a `width` and `depth`; it has at
 * least three finite XZ points, each inside the width by depth rectangle
 * centred on the frame within its rounding, encloses positive area and is
 * simple, no two of its non-adjacent edges meeting, because the render clips
 * the surface's graphics to it.
 */
export function validateAffordance(
  affordance: IAutoMovieAffordance,
  path: string,
  collector: IAutoMovieViolationAppendRotationSink,
): void {
  validateTransformScalars({
    transform: affordance.frame,
    path: `${path}.frame`,
    label: "affordance frame",
    collector,
  });

  const { travel, reverse }: IAutoMovieAffordance = affordance;
  const twoWay: boolean = REVERSIBLE.has(affordance.kind);
  if (
    twoWay &&
    (travel !== undefined || reverse !== undefined) &&
    (travel ?? 0) === 0 &&
    (reverse ?? 0) === 0
  )
    collector.push(
      "range",
      `${path}.travel`,
      "an articulation's travel and reverse must not both be 0",
      travel,
    );

  // Every optional dimension an action law reads is a positive length or angle.
  for (const name of DIMENSIONS) {
    const value: number | undefined = affordance[name];
    if (twoWay && value === 0 && (name === "travel" || name === "reverse"))
      continue;
    const openingRadius: boolean =
      name === "radius" && affordance.kind === "circular-aperture";
    if (
      openingRadius
        ? value === undefined || value <= 0
        : value !== undefined && value <= 0
    )
      collector.push(
        "range",
        `${path}.${name}`,
        `affordance ${name} must be > 0, but was ${value}`,
        value,
      );
  }

  if (affordance.kind === "cavity") {
    for (const name of ["width", "depth", "height", "retention"] as const)
      if (affordance[name] === undefined)
        collector.push(
          "type",
          `${path}.${name}`,
          `a "cavity" affordance needs its ${name}`,
          undefined,
        );
    if (affordance.retention === "lid-closed" && affordance.gate === undefined)
      collector.push(
        "type",
        `${path}.gate`,
        "a cavity its lid keeps shut needs the gate that closes it",
        undefined,
      );
  }

  if (affordance.outline !== undefined)
    validateOutline(
      affordance,
      affordance.outline,
      `${path}.outline`,
      collector,
    );

  if (affordance.kind !== "stack-top") {
    if (affordance.extent !== null)
      collector.push(
        "type",
        `${path}.extent`,
        `a "${affordance.kind ?? "plain"}" affordance is point-like and must have extent null`,
        affordance.extent,
      );
    return;
  }

  const extent: IAutoMovieVector3[] | null = affordance.extent;
  if (extent === null) {
    collector.push(
      "type",
      `${path}.extent`,
      'a "stack-top" affordance needs an extent polygon (the supporting face)',
      extent,
    );
    return;
  }
  if (extent.length < 3)
    collector.push(
      "type",
      `${path}.extent`,
      `a stack-top extent needs at least 3 points, but had ${extent.length}`,
      extent.length,
    );
  if (
    extent.length >= 3 &&
    prepareConvexHull2D()(extent).length < 3
  )
    collector.push(
      "type",
      `${path}.extent`,
      "stack-top extent points are collinear: they enclose no area",
      extent,
    );
}
