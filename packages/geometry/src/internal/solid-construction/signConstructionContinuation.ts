export function signConstructionContinuation(
  hostEnd: "bottom" | "top",
  partEnd: "bottom" | "top",
): 1 | -1 {
  return hostEnd !== partEnd ? 1 : -1;
}
