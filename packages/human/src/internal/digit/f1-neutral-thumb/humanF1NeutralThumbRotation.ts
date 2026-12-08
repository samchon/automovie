import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { HUMAN_F1_NEUTRAL_THUMB_PARAMS } from "../../../generation/f1/AutoMovieHumanF1NeutralThumbPreset";
import type { IHumanNeutralThumbParams } from "../../limbs/neutral-thumb/IHumanNeutralThumbParams";
import { solveHumanNeutralThumbRotation } from "../../limbs/neutral-thumb/solveHumanNeutralThumbRotation";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * Resolve F1's placed thumb/hand families and world landmarks, delegating the
 * CMC neutral-0 adduction clearance solve to the general parameterized
 * `solveHumanNeutralThumbRotation` builder with `HUMAN_F1_NEUTRAL_THUMB_PARAMS`
 * as the default specimen preset.
 */
export function humanF1NeutralThumbRotation(
  placed: IAutoMovieHumanF1.IAssembly,
  layer: number,
  params: IHumanNeutralThumbParams = HUMAN_F1_NEUTRAL_THUMB_PARAMS,
): AutoMovieMatrix3Tuple {
  const thumb: IAutoMovieHumanF1.IDigit | undefined = placed.digits.find(
    (digit: IAutoMovieHumanF1.IDigit): boolean =>
      digit.family.name === params.thumbDigitName,
  );
  if (thumb === undefined)
    throw new Error("assembly has no thumb digit " + params.thumbDigitName);
  const handFrame: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get(
    params.handFrameName,
  );
  const thumbFrame: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get(
    params.thumbFrameName,
  );
  if (handFrame === undefined || thumbFrame === undefined)
    throw new Error(
      "assembly is missing hand or thumb metacarpal segment frame",
    );

  return solveHumanNeutralThumbRotation({
    thumbFamily: thumb.family,
    handFamily: placed.body.hand,
    handFrame,
    thumbFrame,
    landmarks: {
      cmcOrigin: humanF1PlacementPoint("thumb1", placed.frames),
      mcpOrigin: humanF1PlacementPoint("thumb2", placed.frames),
      handOrigin: humanF1PlacementPoint("hand", placed.frames),
      indexMcpOrigin: humanF1PlacementPoint("index1", placed.frames),
    },
    layerPitchMm: layer,
    params,
  });
}
