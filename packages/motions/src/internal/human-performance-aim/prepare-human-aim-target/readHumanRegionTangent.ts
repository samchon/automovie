import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The surface frame a tangent offset lays beside a region of a body: the point
 * on the body's curved surface the offset reaches from the region's point, and
 * its outward normal, on the region's bone
 * (`AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset`,
 * which mirrors a left region from its right twin). The region's own frame
 * without an offset.
 * Parameter body: The body the region is on.
 * Parameter region: The region.
 * Parameter tangent: The offset in the region's tangent plane, metres.
 * Returns: The surface frame, bone-local.
 * Refuses `parameter` on `target.tangent` for a region the surface offset does
 * not place (the palms, soles, heels, seat and the digits' tips and pads).
 */
export function readHumanRegionTangent(
  body: Pick<IAutoMovieMotionHumanBody, "skeleton" | "profile" | "surfaces">,
  region: AutoMovieHumanoidRegion,
  tangent: IAutoMovieHumanoidSurfaces.ITangent | undefined,
): IAutoMovieHumanoidSurfaces.IFrame | undefined {
  const own: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    body.surfaces.regions[region];
  if (tangent === undefined || own === undefined) return own;
  if (tangent.up === 0 && tangent.out === 0) return own;
  let offset: (
    tangent: IAutoMovieHumanoidSurfaces.ITangent,
  ) => IAutoMovieHumanoidSurfaces.IFrame;
  // Process boundary: the engine throws for a region it does not place by a
  // ray; the action refuses that region's offset by its cause.
  try {
    offset = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
      body.skeleton,
      body.profile,
      region,
    );
  } catch {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target.tangent",
      value: region,
      reason: `the ${region} is not a surface an offset can be laid across`,
      fix: "aim at the region's own point, or offset across a trunk, head or limb surface",
    });
  }
  return offset(tangent);
}
