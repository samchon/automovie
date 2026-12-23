import type {
  AutoMovieHumanoidBone,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Reject nonfinite components and any departure from the inspected rest pose. */
export function assertTransformMatches(
  bone: AutoMovieHumanoidBone,
  actual: IAutoMovieTransform,
  expected: IAutoMovieTransform,
): void {
  const components: Array<[string, number, number]> = [
    ["translation.x", actual.translation.x, expected.translation.x],
    ["translation.y", actual.translation.y, expected.translation.y],
    ["translation.z", actual.translation.z, expected.translation.z],
    ["rotation.x", actual.rotation.x, expected.rotation.x],
    ["rotation.y", actual.rotation.y, expected.rotation.y],
    ["rotation.z", actual.rotation.z, expected.rotation.z],
    ["rotation.w", actual.rotation.w, expected.rotation.w],
    ["scale.x", actual.scale.x, expected.scale.x],
    ["scale.y", actual.scale.y, expected.scale.y],
    ["scale.z", actual.scale.z, expected.scale.z],
  ];
  for (const [path, value, inspected] of components)
    // Detect overflow from folding finite helper-node scales into the transform.
    if (Math.abs(value) === Infinity || value !== inspected)
      throw new Error(
        `External motion source rig bone "${bone}" rest ${path} ${value} does not match inspected value ${inspected}.`,
      );
}
