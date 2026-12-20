import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceUvFrameResult } from "./ISurfaceUvFrameResult";
import { LEVEL_FACE_LIMIT } from "./LEVEL_FACE_LIMIT";
import { inPlaneAxis } from "./inPlaneAxis";

const cross = AutoMovieGeometryVector3.cross;

/*
 * The in-plane metre frame one planar face measures its texture coordinates in,
 * decided by the face's normal and nothing else.
 *
 * Both branches return an orthonormal pair with `u x v === normal`, so a metre
 * on the face is a unit in the atlas whichever way the face points and the
 * image is never mirrored by the frame alone.
 *
 * An upright face takes world up projected into its plane as V, which is what
 * makes coursing continue around a corner: two faces meeting at a vertical edge
 * share the same V function of position even though their planes differ. A
 * level face has no up to project, so it falls back to world +X as U, and the
 * cross product then carries a floor and a ceiling to mirrored V, which keeps
 * each of them reading the right way round from its own side.
 *
 * The switch is drawn where the projection stops being conditioned rather than
 * where a face stops looking level: at the limit the residual up-component is
 * still 1.4 mm per metre, which normalizes without loss, so a steep roof and a
 * barely-tilted soffit both stay on the upright rule and only a face level to
 * within a twelfth of a degree leaves it. That switch is itself a declared
 * orientation seam: faces on opposite sides of it do not claim grain continuity
 * merely because their normals are close.
 */
export function surfaceUvFrame(
  normal: IAutoMovieVector3,
): ISurfaceUvFrameResult {
  if (Math.abs(normal.y) < LEVEL_FACE_LIMIT) {
    const v: IAutoMovieVector3 = inPlaneAxis({ x: 0, y: 1, z: 0 }, normal);
    return { u: cross(v, normal), v };
  }
  const u: IAutoMovieVector3 = inPlaneAxis({ x: 1, y: 0, z: 0 }, normal);
  return { u, v: cross(normal, u) };
}
