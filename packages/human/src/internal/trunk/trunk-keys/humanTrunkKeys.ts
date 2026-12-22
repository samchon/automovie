import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkKeys,
} from "@automovie/interface";

import { HUMAN_TRUNK_SHAPES_AXILLA } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_AXILLA";
import { HUMAN_TRUNK_SHAPES_AXILLA_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_AXILLA_WIDTH";
import { HUMAN_TRUNK_SHAPES_BUST } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_BUST";
import { HUMAN_TRUNK_SHAPES_BUTTOCK } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_BUTTOCK";
import { HUMAN_TRUNK_SHAPES_CROTCH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH";
import { HUMAN_TRUNK_SHAPES_CROTCH_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH_WIDTH";
import { HUMAN_TRUNK_SHAPES_FOLD } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_FOLD";
import { HUMAN_TRUNK_SHAPES_HIGH_HIP } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_HIGH_HIP";
import { HUMAN_TRUNK_SHAPES_SHOULDER } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_SHOULDER";
import { HUMAN_TRUNK_SHAPES_WAIST } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_WAIST";
import { humanTrunkShapesKey } from "../trunk-shapes/humanTrunkShapesKey";
import { humanTrunkKeysHeights } from "./humanTrunkKeysHeights";

/**
 * The trunk section's measures at each landmark station: the survey's shape at
 * that landmark, sized by the person's half width there.
 *
 * @param inputs The person's stature, landmark heights and half widths.
 * @returns The keys by rising height, from the crotch to the shoulder point.
 */
export function humanTrunkKeys(
  inputs: IAutoMovieHumanTrunkKeys.IInputs,
): IAutoMovieHumanTrunkKey[] {
  const { stature, stations, widths, shoulder } = inputs;
  const heights: IAutoMovieHumanTrunkKeys.Heights = humanTrunkKeysHeights(stations);

  return [
    humanTrunkShapesKey(
      stations.crotch,
      HUMAN_TRUNK_SHAPES_CROTCH_WIDTH * widths.buttock,
      HUMAN_TRUNK_SHAPES_CROTCH,
      stature,
    ),
    humanTrunkShapesKey(
      stations.buttock,
      widths.buttock,
      HUMAN_TRUNK_SHAPES_BUTTOCK,
      stature,
    ),
    {
      ...humanTrunkShapesKey(
        heights.highHip,
        widths.highHip,
        HUMAN_TRUNK_SHAPES_HIGH_HIP,
        stature,
      ),
      front: null,
    },
    humanTrunkShapesKey(heights.waist, widths.waist, HUMAN_TRUNK_SHAPES_WAIST, stature),
    humanTrunkShapesKey(heights.fold, widths.fold, HUMAN_TRUNK_SHAPES_FOLD, stature),
    humanTrunkShapesKey(heights.bust, widths.bust, HUMAN_TRUNK_SHAPES_BUST, stature),
    humanTrunkShapesKey(
      stations.axilla,
      HUMAN_TRUNK_SHAPES_AXILLA_WIDTH * widths.bust,
      HUMAN_TRUNK_SHAPES_AXILLA,
      stature,
    ),
    {
      y: stations.shoulder,
      width: shoulder,
      middle: HUMAN_TRUNK_SHAPES_SHOULDER.middle * stature,
      front: HUMAN_TRUNK_SHAPES_SHOULDER.front * stature,
      back: HUMAN_TRUNK_SHAPES_SHOULDER.back * stature,
      squareFront: HUMAN_TRUNK_SHAPES_SHOULDER.squareFront,
      squareBack: HUMAN_TRUNK_SHAPES_SHOULDER.squareBack,
    },
  ];
}
