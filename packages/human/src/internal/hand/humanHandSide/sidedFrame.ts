import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { AutoMovieHumanLimbFrame } from "../../../generation/AutoMovieHumanLimbFrame";

export function sidedFrame(
  f: IAutoMovieLoftSectionFrame,
  sign: 1 | -1,
): IAutoMovieLoftSectionFrame {
  return sign === 1 ? f : AutoMovieHumanLimbFrame.mirror(f);
}
