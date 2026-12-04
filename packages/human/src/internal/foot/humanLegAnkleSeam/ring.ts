import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyCalibration, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function ring(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
): AutoMovieVector3Tuple[] {
  const foot: IAutoMovieLoftChain = calibration.chains.find(
    (c: IAutoMovieLoftChain): boolean => c.name === `foot.${side}`,
  )!;
  return AutoMovieEngineLoftChain.ring(
    foot,
    foot.layers[foot.layers.length - 1]!.y,
    AutoMovieHumanLegSampling.PHASES,
  );
}
