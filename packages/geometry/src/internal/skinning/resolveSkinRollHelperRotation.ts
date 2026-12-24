import type {
  IAutoMovieQuaternion,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";

/**
 * Evaluate one VRM 1.0 `VRMC_node_constraint`-style roll helper's local
 * rotation relative to its parent bone.
 *
 * Extracts the source bone's articulation `q_art = rest^-1 * posed` in the
 * source's rest frame, isolates its roll angle around `helper.rollAxis` by
 * Dobrowolski swing-twist projection (singularity-free across all orientations
 * away from a 180-degree perpendicular flip), raises that roll to
 * `helper.weight`, and composes it with `helper.rest.rotation`.
 *
 * When `helper.parent === helper.source`, the helper lives in the source's own
 * frame, so `q_roll^weight * helper.rest.rotation` keeps 100% of the source's
 * swing while scaling its twist by `1 + weight`. When `helper.parent !==
 * helper.source` (sibling roll constraint), `q_roll^weight` is conjugated into
 * the source's parent frame before composing with `helper.rest.rotation`.
 */
export function resolveSkinRollHelperRotation(
  sourceRestLocal: IAutoMovieQuaternion,
  sourcePosedLocal: IAutoMovieQuaternion,
  helper: Pick<
    IAutoMovieSkinRollHelper,
    "parent" | "source" | "rest" | "rollAxis" | "weight"
  >,
): IAutoMovieQuaternion {
  const articulation: IAutoMovieQuaternion = multiply(
    inverse(sourceRestLocal),
    sourcePosedLocal,
  );
  const ux: number = helper.rollAxis === "x" ? 1 : 0;
  const uy: number = helper.rollAxis === "y" ? 1 : 0;
  const uz: number = helper.rollAxis === "z" ? 1 : 0;
  let proj: number =
    articulation.x * ux + articulation.y * uy + articulation.z * uz;
  let w: number = articulation.w;
  if (w < 0) {
    proj = -proj;
    w = -w;
  }
  const normSq: number = proj * proj + w * w;
  // A half turn aside leaves no roll but what the squares round to.
  if (normSq < weldDistance(1) || helper.weight === 0)
    return normalize(helper.rest.rotation);

  const angle: number = 2 * Math.atan2(proj, w);
  const half: number = 0.5 * helper.weight * angle;
  const s: number = Math.sin(half);
  const c: number = Math.cos(half);
  const rollLocal: IAutoMovieQuaternion = {
    x: ux * s,
    y: uy * s,
    z: uz * s,
    w: c,
  };
  const rollInParent: IAutoMovieQuaternion =
    helper.parent === helper.source
      ? rollLocal
      : multiply(multiply(sourceRestLocal, rollLocal), inverse(sourceRestLocal));
  return normalize(multiply(rollInParent, helper.rest.rotation));
}
