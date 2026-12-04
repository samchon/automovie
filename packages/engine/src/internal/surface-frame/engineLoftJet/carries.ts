import type { IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieEngineLoftSection } from "../../../geometry/AutoMovieEngineLoftSection";

export function carries(chain: IAutoMovieLoftChain): boolean {
  return (
    chain.solid !== undefined ||
    (AutoMovieEngineLoftSection.regular(chain) &&
      chain.layers.every(
        (l: IAutoMovieLoftChain.ILayer): boolean =>
          l.frame !== undefined &&
          l.frameSlopes !== undefined &&
          l.frameCurvatures !== undefined,
      ))
  );
}
