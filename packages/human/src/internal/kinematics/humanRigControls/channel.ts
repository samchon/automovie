import type { AutoMovieHumanPoseDegreeChannel } from "@automovie/interface";

import { isChannel } from "./isChannel";

export function channel(value: string): AutoMovieHumanPoseDegreeChannel {
  if (!isChannel(value))
    throw new Error(`Unknown Human degree channel: ${value}`);
  return value;
}
