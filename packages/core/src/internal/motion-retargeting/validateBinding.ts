import {
  AutoMovieHumanoidBone,
  IAutoMovieProfileBinding,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

export function validateBinding(
  label: "sourceBinding" | "targetBinding",
  binding: IAutoMovieProfileBinding | undefined,
  requiredBones: readonly AutoMovieHumanoidBone[],
  collector: IAutoMovieViolationCollector,
): void {
  if (binding === undefined) return;
  for (const bone of requiredBones) {
    const mapped: string | undefined = binding.boneMap[bone];
    if (mapped === undefined)
      collector.push(
        "type",
        `$input.${label}.boneMap.${bone}`,
        `binding must map required humanoid bone "${bone}" to a concrete node id`,
        mapped,
      );
  }
}
