import { AutoMovieGeometryLoftChain } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegCrotchRoot,
} from "@automovie/interface";

import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import { humanLegCrotchRootArcs } from "./humanLegCrotchRootArcs";
import { humanLegCrotchRootPhases } from "./humanLegCrotchRootPhases";

/**
 * The arc of the trunk's bottom ring that a leg takes, world, in its own
 * phase order.
 */
export function humanLegCrotchRootRing(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
): AutoMovieVector3Tuple[] {
  const taken: IAutoMovieHumanLegCrotchRoot.IArcs = humanLegCrotchRootArcs(
    calibration,
    side,
  );
  return taken.arcs.flatMap(
    ([from, to]: [number, number]): AutoMovieVector3Tuple[] =>
      humanCalibratedValue(
        AutoMovieGeometryLoftChain.ring(
          taken.trunk,
          taken.trunk.layers[0]!.y,
          humanLegCrotchRootPhases(from, to),
        ),
      ),
  );
}
