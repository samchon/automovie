import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

/**
 * Validate the actual material inputs of a full body or a trunk tape request.
 * Never inspect absent limb groups when resolving a tape.
 */
export function validateHumanNativeCalipers(
  fields: IAutoMovieHumanNativeFields | IAutoMovieHumanNativeFields.ITapeFields,
  scope: "all" | "tapes" = "all",
): void {
  function size(value: IAutoMovieHumanNativeFields.ISize, name: string): void {
    if (
      !Number.isFinite(value.depth) ||
      !Number.isFinite(value.breadth) ||
      !(value.depth > 0 && value.breadth > 0)
    )
      throw new Error("positive finite native calipers required at " + name);
  }
  size(fields.wall.hipSkin, "wall.hipSkin");
  size(fields.wall.omphalionWall, "wall.omphalionWall");
  size(fields.wall.underbustWall, "wall.underbustWall");
  size(fields.wall.bustWall, "wall.bustWall");
  size(fields.wall.neckSkin, "wall.neckSkin");
  size(fields.wall.headSkin, "wall.headSkin");
  size(fields.roots.arm, "roots.arm");
  size(fields.roots.breast, "roots.breast");
  if (!Number.isFinite(fields.breastProjection) || fields.breastProjection <= 0)
    throw new Error("breastProjection must be finite and positive");
  if (scope === "tapes") return;
  if (!("arm" in fields)) throw new Error("missing native limb fields");
  size(fields.roots.leg, "roots.leg");
  size(fields.roots.nose, "roots.nose");
  size(fields.arm.upperArm, "arm.upperArm");
  size(fields.arm.elbow, "arm.elbow");
  size(fields.arm.forearm, "arm.forearm");
  size(fields.arm.wrist, "arm.wrist");
  size(fields.leg.knee, "leg.knee");
  size(fields.leg.calf, "leg.calf");
  size(fields.leg.ankle, "leg.ankle");
  size(fields.extremities.hand, "extremities.hand");
  size(fields.extremities.foot, "extremities.foot");
  size(fields.extremities.finger, "extremities.finger");
  size(fields.extremities.toe, "extremities.toe");
  if (
    !Number.isFinite(fields.hipJointCentreBreadth) ||
    fields.hipJointCentreBreadth <= 0
  )
    throw new Error("hipJointCentreBreadth must be finite and positive");
}
