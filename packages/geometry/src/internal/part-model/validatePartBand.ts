import type {
  IAutoMoviePartBand,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, scale } from "../vectors/vector3";
import { transformToPartFrame } from "./transformToPartFrame";

/**
 * Validate a rolling contact band and transform it into its turning joint and owning link frames.
 *
 * Requires a positive radius, nonnegative coaxial bounds, an ordered non-empty axial
 * interval along band port `+Y`, a rotational hinge axis carrying the band's link, and
 * perpendicular separation and directed angular deviation within the declared tolerances.
 */
export function validatePartBand(
  band: Omit<IAutoMoviePartBand, "radius" | "interval"> & {
    readonly radius: number;
    readonly interval: readonly [number, number];
  },
  port: IAutoMovieGeometryPartCompiled.IPort,
  jointId: string,
  jointKind: "hinge" | "slide",
  jointRestFrame: IAutoMovieTransform,
  linkParents: ReadonlyMap<string, string | null>,
  path: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieGeometryPartCompiled.IBand | null {
  const before: number = issues.errors.length;
  if (jointKind !== "hinge")
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "axis"],
      `A rolling band requires a rotational hinge axis, not a ${jointKind}.`,
      jointId,
    );
  if (band.radius > 0 && band.radius !== Infinity) {
    // Valid positive rolling radius.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "radius"],
      `Expected a positive rolling radius in metres; received ${band.radius} m.`,
      band.radius,
    );
  }
  if (band.coaxialGap >= 0 && band.coaxialGap !== Infinity) {
    // Valid nonnegative gap bound.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "coaxialGap"],
      `Expected a nonnegative coaxialGap in metres; received ${band.coaxialGap} m.`,
      band.coaxialGap,
    );
  }
  if (band.coaxialAngle >= 0 && band.coaxialAngle !== Infinity) {
    // Valid nonnegative angle bound.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "coaxialAngle"],
      `Expected a nonnegative coaxialAngle in degrees; received ${band.coaxialAngle} deg.`,
      band.coaxialAngle,
    );
  }
  const [low, high]: readonly [number, number] = band.interval;
  if (low < high && Math.abs(low) !== Infinity && Math.abs(high) !== Infinity) {
    // Ordered non-empty axial interval.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "interval"],
      `Expected an ordered non-empty axial interval [low, high] in metres; received [${low}, ${high}] m.`,
      low,
    );
  }
  // Confirm the band's owning link is carried by the turning hinge joint.
  let carried: boolean = false;
  for (
    let cursor: string | null | undefined = port.link;
    cursor !== null && cursor !== undefined;
    cursor = linkParents.get(cursor)
  ) {
    if (cursor === jointId) {
      carried = true;
      break;
    }
  }
  if (!carried)
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "at"],
      `Rolling band port on link "${port.link}" is not carried by turning joint "${jointId}".`,
      port.link,
    );
  if (issues.errors.length !== before) return null;

  const jointFrame: IAutoMovieTransform = compose(
    invertFrame(jointRestFrame),
    port.restFrame,
  );
  const axisInJoint: IAutoMovieVector3 = rotateVector(jointFrame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const axisInLink: IAutoMovieVector3 = rotateVector(port.frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const clampedCos: number = Math.max(-1, Math.min(1, axisInJoint.y));
  const measuredAngle: number = acosBinary64(clampedCos) * (180 / Math.PI);
  const startPoint: IAutoMovieVector3 = add(
    jointFrame.translation,
    scale(axisInJoint, low),
  );
  const endPoint: IAutoMovieVector3 = add(
    jointFrame.translation,
    scale(axisInJoint, high),
  );
  // Distance from a line segment to the joint +Y axis is convex, so its maximum lies at an endpoint.
  const measuredGap: number = Math.max(
    hypotBinary64(startPoint.x, startPoint.z),
    hypotBinary64(endPoint.x, endPoint.z),
  );
  const reach: number = Math.max(
    band.radius,
    Math.abs(low),
    Math.abs(high),
    hypotBinary64(jointFrame.translation.x, jointFrame.translation.z),
  );
  const gapTol: number = weldDistance(reach);
  const angleTol: number = 1e-10;
  if (measuredGap <= band.coaxialGap + gapTol) {
    // Perpendicular axis separation within declared bound.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "coaxialGap"],
      `Rolling band perpendicular separation ${measuredGap} m exceeds coaxialGap ${band.coaxialGap} m.`,
      measuredGap,
    );
  }
  if (measuredAngle <= band.coaxialAngle + angleTol) {
    // Directed angular separation within declared bound.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "coaxialAngle"],
      `Rolling band angular separation ${measuredAngle} deg exceeds coaxialAngle ${band.coaxialAngle} deg.`,
      measuredAngle,
    );
  }
  if (issues.errors.length !== before) return null;
  const centerOffset: number = low + (high - low) / 2;
  const centerInJoint: IAutoMovieVector3 = add(
    jointFrame.translation,
    scale(axisInJoint, centerOffset),
  );
  return {
    link: port.link,
    joint: jointId,
    frame: port.frame,
    partFrame: transformToPartFrame(port.frame),
    axisInLink,
    jointFrame,
    restFrame: port.restFrame,
    radius: band.radius,
    interval: [low, high],
    centerOffset,
    width: high - low,
    centerInJoint,
    material: band.material,
    coaxialGap: band.coaxialGap,
    coaxialAngle: band.coaxialAngle,
    measuredGap,
    measuredAngle,
    occurrence: port.occurrence,
  };
}
