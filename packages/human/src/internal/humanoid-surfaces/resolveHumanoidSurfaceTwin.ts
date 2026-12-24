export function resolveHumanoidSurfaceTwin(
  region: string,
): string | undefined {
  if (region === "spleen") return "liver";
  return region.endsWith("Left")
    ? region.replace(/Left$/, "Right")
    : undefined;
}
