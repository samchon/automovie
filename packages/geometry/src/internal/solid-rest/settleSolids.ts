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
  rotateVector,
  rotateVectorInto,
} from "../rotation/quaternion";
import { axisAngle } from "../rotation/quaternion/axisAngle";
import { length, subtract } from "../vectors/vector3";
import type { IRestCorner } from "./IRestCorner";
import type { IRestTip } from "./IRestTip";
import { findRestTip } from "./findRestTip";
import { turnUntilTouch } from "./turnUntilTouch";

/**
 * Let a thing tip from support to support until it stays.
 *
 * Each solid is the hull of its core points widened by a radius, so the thing touches the ground with the balls
 * that lie deepest, and the hull is never built.
 *
 * A turn keeps the distance between the centre of mass and the corner or edge about which it goes. The next one
 * is nearer to the point under the centre at the same height, so with one radius that distance falls with every
 * change. No corner or edge then comes twice, and `n` corners take fewer than `4 * n` turns. With several radii
 * one can come back lower down. The walk still ends, because a turn that does not lower the represented height
 * of the centre is the last one.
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
  const initial: IAutoMovieQuaternion = normalize(start);
  let rotation: IAutoMovieQuaternion = initial;
  const tolerance: number = weldDistance(reach);

  const warnings: IAutoMovieConstraintError[] = [];
  const corners = own.map(({ radius }) => ({ x: 0, y: 0, z: 0, radius }));
  const touching: IRestCorner[] = [];
  const hull = prepareVertices("x", "z");
  let last: number = Infinity;
  while (true) {
    let height: number = -Infinity;
    for (let i: number = 0; i < own.length; ++i) {
      const corner = corners[i]!;
      rotateVectorInto(rotation, own[i]!, corner);
      height = Math.max(height, corner.radius - corner.y);
    }
    touching.length = 0;
    for (const corner of corners)
      if (corner.radius - corner.y >= height - tolerance) touching.push(corner);
    const support: readonly IRestCorner[] = outline(touching, hull);
    const tip: IRestTip | null = findRestTip(support, tolerance);
    // Below the rounding of the height no further turn can be told from none.
    const stalled: boolean = tip !== null && height >= last;
    if (stalled)
      warnings.push(
        finding("warning", "physics", "$input.solids", height, "A support under the centre of mass.",
          "The next support did not lower the represented height of the centre of mass.",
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
        axisAngle(tip.axis, (turnUntilTouch(corners, tip, tolerance) * 180) / Math.PI),
        rotation,
      ),
    );
  }

  function rest(
    height: number,
    support: readonly IRestCorner[],
  ): IAutoMovieResult<AutoMovieGeometryRest.IRest, IAutoMovieConstraintError, null> {
    const centre: IAutoMovieVector3 = rotateVector(initial, centerOfMass);
    const { x, z } = centre;
    return {
      success: true,
      value: {
        pose: {
          position: subtract(
            { x, y: height, z },
            rotation === initial ? centre : rotateVector(rotation, centerOfMass),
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
function outline(
  corners: readonly IRestCorner[],
  build: (points: readonly IRestCorner[]) => readonly IRestCorner[],
): readonly IRestCorner[] {
  const hull: readonly IRestCorner[] = build(corners);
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
