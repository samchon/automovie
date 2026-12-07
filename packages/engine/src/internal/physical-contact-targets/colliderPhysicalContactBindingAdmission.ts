import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * Keep the same first matching bone, collider and material within each profile.
 */
export function colliderPhysicalContactBindingAdmission(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
  id: string,
): IAutoMoviePhysicalShape | undefined {
  return profile.segments
    .find((segment) => segment.bone === bone)
    ?.shapes.find((shape) => shape.id === id);
}
