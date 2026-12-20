import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

/** Copy a frame's numbers, so layer copies share no references. */
export function copyFrame(
  frame: IAutoMovieLoftSectionFrame,
): IAutoMovieLoftSectionFrame {
  return { origin: [...frame.origin], u: [...frame.u], v: [...frame.v] };
}
