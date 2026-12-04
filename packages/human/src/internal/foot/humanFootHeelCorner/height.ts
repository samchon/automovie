import type { IAutoMovieHumanFootFrame } from "@automovie/interface";

import { HEIGHT } from "./types/HEIGHT";

export function height(frame: IAutoMovieHumanFootFrame.IFrame): number {
  return HEIGHT * frame.L;
}
