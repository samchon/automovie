import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

export function horizontal(y: number): IAutoMovieLoftSectionFrame {
  return { origin: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1] };
}
