export function resolveHumanoidSurfaceMedian(
  region: string,
): boolean {
  return (
    !region.endsWith("Left") &&
    !region.endsWith("Right") &&
    region !== "liver" &&
    region !== "spleen"
  );
}
