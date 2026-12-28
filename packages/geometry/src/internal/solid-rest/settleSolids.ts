import type {
  IAutoMovieConstraintError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryRest } from "../../space/AutoMovieGeometryRest";
import { representableBinary64 } from "../binary64/representableBinary64";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { weldDistance } from "../mesh-topology/weldDistance";
import { modelSolidCore } from "../model-runtime/modelSolidCore";
import {
  identity,
  multiply,
  normalize,
  prepareAxisAngle,
  rotateVector,
} from "../rotation/quaternion";
import { length, subtract } from "../vectors/vector3";
import type { IRestCorner } from "./IRestCorner";
import type { IRestTip } from "./IRestTip";
import { findRestTip } from "./findRestTip";
import { turnUntilTouch } from "./turnUntilTouch";

/**
 * Let a thing tip from support to support until it stays.
 *
 * Each solid is the hull of its core points widened by a radius, so the thing touches the ground with the balls
 * that lie deepest, and the hull is never built. Every turn lowers the centre of mass, so no support comes
 * twice and the walk ends.
 */
export function settleSolids({
  solids,
  centerOfMass,
  rotation: start = identity(),
}: AutoMovieGeometryRest.IProps): IAutoMovieResult<
  AutoMovieGeometryRest.IRest,
  IAutoMovieConstraintError,
  null
> {
  const own: readonly IRestCorner[] = solids.flatMap((solid) => {
    const { points, radius } = modelSolidCore(solid);
    return points.map((point) => ({ ...subtract(point, centerOfMass), radius }));
  });
  const reach: number = own.reduce(
    (most, corner) => Math.max(most, length(corner) + corner.radius),
    0,
  );
  let rotation: IAutoMovieQuaternion = normalize(start);
  const errors: IAutoMovieConstraintError[] = [];
  if (own.length === 0)
    errors.push(
      finding("error", "missing", "$input.solids", solids, "At least one solid.",
        "Nothing of the thing can touch the ground.", "Give its solids."),
    );
  // Detects arithmetic overflow in solid offsets or bounding reach.
  if (!representableBinary64(reach))
    errors.push(
      finding("error", "range", "$input", { centerOfMass, rotation: start }, "Finite numbers.",
        "A place that is no number touches nothing.", "State finite solids, centre and rotation."),
    );
  if (errors.length > 0) return { success: false, value: null, errors };
  const tolerance: number = weldDistance(reach);

  const warnings: IAutoMovieConstraintError[] = [];
  const maxSteps: number = Math.max(64, 4 * own.length);
  let last: number = Infinity;
  for (let step: number = 0; step < maxSteps; ++step) {
    const corners: readonly IRestCorner[] = own.map((corner) => ({
      ...rotateVector(rotation, corner),
      radius: corner.radius,
    }));
    const height: number = corners.reduce(
      (most, { y, radius }) => Math.max(most, radius - y),
      -Infinity,
    );
    const support: readonly IRestCorner[] = outline(
      corners.filter(({ y, radius }) => radius - y >= height - tolerance),
    );
    const tip: IRestTip | null = findRestTip(support, tolerance);
    // Below the rounding of its height, or at the deterministic step budget, stop cleanly.
    const stalled: boolean = tip !== null &&
      (height >= last ||
      step === maxSteps - 1);
    if (stalled)
      warnings.push(
        finding("warning", "physics", "$input.solids", height, "A support under the centre of mass.",
          "The thing would still tip, but by less than the numbers can tell.",
          "Take the attitude as it is, or state another rotation."),
      );
    if (tip === null || stalled) return rest(height, support);
    if (tip.balanced)
      warnings.push(
        finding("warning", "physics", "$input.rotation", start, "A start that leans to one side.",
          "The centre of mass is right above an edge or a tip, so the thing could fall to the other side as well.",
          "Turn the start a little toward the side on which it shall lie."),
      );
    last = height;
    rotation = normalize(
      multiply(
        prepareAxisAngle(tip.axis)((turnUntilTouch(corners, tip, tolerance) * 180) / Math.PI),
        rotation,
      ),
    );
  }
  return rest(last, []);

  function rest(
    height: number,
    support: readonly IRestCorner[],
  ): IAutoMovieResult<AutoMovieGeometryRest.IRest, IAutoMovieConstraintError, null> {
    const { x, z }: IAutoMovieVector3 = rotateVector(
      normalize(start),
      centerOfMass,
    );
    return {
      success: true,
      value: {
        pose: {
          position: subtract(
            { x, y: height, z },
            rotateVector(rotation, centerOfMass),
          ),
          rotation,
        },
        contacts: support.map((corner) => ({
          x: x + corner.x,
          y: 0,
          z: z + corner.z,
        })),
      },
      ...(warnings.length > 0 ? { warnings } : {}),
    };
  }
}

/** Convex outline from above of the corners on the ground. Corners at one place leave one of them. */
function outline(corners: readonly IRestCorner[]): readonly IRestCorner[] {
  const hull: readonly IRestCorner[] = prepareVertices("x", "z")(corners);
  const kept: readonly IRestCorner[] = hull.filter(
    ({ x, z }, at) => at === 0 || x !== hull[at - 1]!.x || z !== hull[at - 1]!.z,
  );
  return kept.length > 0 ? kept : corners.slice(0, 1);
}

function finding(
  severity: IAutoMovieConstraintError["severity"],
  kind: IAutoMovieConstraintError["kind"],
  path: string,
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind,
    severity,
    path,
    value,
    expected,
    reason,
    fix,
  };
}
