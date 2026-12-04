import type { AutoMovieHumanPoseDegreeChannel } from "@automovie/interface";

import { ANGLES } from "./ANGLES";

export function isChannel(
  value: string,
): value is AutoMovieHumanPoseDegreeChannel {
  return ANGLES.has(value);
}
