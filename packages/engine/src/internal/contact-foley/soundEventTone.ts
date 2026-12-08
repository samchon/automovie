import { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import { productionContactVoice } from "./productionContactVoice";
import { sampleProductionContactTone } from "./sampleProductionContactTone";

export function soundEventTone(
  kind: IAutoMovieProductionSoundEvent["kind"],
  t: number,
  normalized: number,
  noise: number,
): number {
  switch (kind) {
    case "contact":
      return sampleProductionContactTone(
        productionContactVoice(undefined, Infinity),
        t,
        noise,
      );
    case "arrival":
      return Math.sin(2 * Math.PI * (58 + 42 * normalized) * t);
    case "break":
      return noise * 0.9 + Math.sin(2 * Math.PI * 190 * t) * 0.3;
    case "reveal":
      return (
        Math.sin(2 * Math.PI * (220 + 440 * normalized) * t) * 0.7 +
        Math.sin(2 * Math.PI * 330 * t) * 0.3
      );
    case "transition":
      return noise * 0.25 + Math.sin(2 * Math.PI * 88 * t) * 0.5;
  }
}
