import type {
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

export function allowancePhysicalContactBindingAdmission(
  profile: IAutoMoviePhysicalProfile,
  shape: IAutoMoviePhysicalShape | undefined,
): number {
  const material: IAutoMoviePhysicalMaterial | undefined =
    profile.materials.find((item) => item.id === shape?.material);
  return material && material.compliance > 0
    ? (material.maximumCompression ?? 0)
    : 0;
}
