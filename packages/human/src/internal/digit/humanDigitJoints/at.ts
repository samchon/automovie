import { AutoMovieEngineHandAnthropometry } from "@automovie/engine";
import type { AutoMovieHumanSex, IAutoMovieHandAnthropometry } from "@automovie/interface";

export function at(
  sex: AutoMovieHumanSex,
  handLength: number,
  digit: 1 | 2 | 3 | 4 | 5,
  joint: 1 | 2,
): IAutoMovieHandAnthropometry.IJoint {
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  const scale: number =
    handLength / AutoMovieEngineHandAnthropometry.HAND_LENGTH[k];
  const read: IAutoMovieHandAnthropometry.IJoint =
    AutoMovieEngineHandAnthropometry.JOINTS[k][digit - 1]![joint - 1]!;
  return { breadth: scale * read.breadth, girth: scale * read.girth };
}
