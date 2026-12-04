import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbRest, IAutoMovieHumanTrunkInputs } from "@automovie/interface";
import { AutoMovieHumanTrunkLandmarks } from "../../../generation/AutoMovieHumanTrunkLandmarks";
import { AutoMovieHumanTrunkShapes } from "../../../generation/AutoMovieHumanTrunkShapes";

export function create(
  inputs: Pick<
    IAutoMovieHumanTrunkInputs,
    "acromion" | "biacromial" | "scale"
  >,
  stature: number,
  neckSupport: Readonly<AutoMovieVector3Tuple>,
  halfBreadth: number = inputs.biacromial / 2,
): IAutoMovieHumanLimbRest.IShoulder {
  const shoulder: [number, number, number] = [
    AutoMovieHumanTrunkShapes.SHOULDER.middle * stature,
    inputs.acromion,
    halfBreadth,
  ];
  return {
    shoulder,
    glenohumeral: AutoMovieHumanTrunkLandmarks.glenohumeral(
      shoulder,
      neckSupport,
      inputs.scale,
    ),
  };
}
