import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyCalibration, IAutoMovieHumanLegCrotchRoot } from "@automovie/interface";

import { arcs } from "./arcs";
import { phases } from "./phases";

export function ring(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
): AutoMovieVector3Tuple[] {
  const taken: IAutoMovieHumanLegCrotchRoot.IArcs = arcs(calibration, side);
  return taken.arcs.flatMap(
    ([from, to]: [number, number]): AutoMovieVector3Tuple[] =>
      AutoMovieEngineLoftChain.ring(
        taken.trunk,
        taken.trunk.layers[0]!.y,
        phases(from, to),
      ),
  );
}
