import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { HUMAN_GLUTEAL_DOME_LATERAL } from "../gluteal-dome/HUMAN_GLUTEAL_DOME_LATERAL";
import { humanGlutealDomeCreate } from "../gluteal-dome/humanGlutealDomeCreate";
import { humanGlutealFrameCreate } from "../gluteal-frame/humanGlutealFrameCreate";
import { humanTrunkPathsPoint } from "../trunk-paths/humanTrunkPathsPoint";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { humanTrunkFeaturesPhaseAt } from "./humanTrunkFeaturesPhaseAt";

/**
 * The gluteal mass in its own frame.
 *
 * @param col The column.
 * @param sites The landmark heights and the buttock's projection.
 * @returns The left buttock as a height field.
 */
export function humanTrunkFeaturesGlutealDome(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieHumanTrunkFeature {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.buttock);
  const controls: number[] = humanTrunkRingControls(s);

  // The gluteal mass's own frame stands on the back wall at the buttock point.
  const lateral: number = HUMAN_GLUTEAL_DOME_LATERAL * s.width;
  const apex: [number, number, number] = humanTrunkPathsPoint(
    s,
    [],
    lateral,
    "back",
    controls,
  );
  const j: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      humanTrunkFeaturesPhaseAt(controls, "back", lateral),
    );
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    humanGlutealFrameCreate({ apex, tangent: [j[2], j[3]] });

  return humanGlutealDomeCreate({
    frame,
    width: s.width,
    lower: sites.buttock - sites.crotch,
    upper: Math.max(10, sites.iliocristale - sites.buttock),
    projection: sites.buttockProjection,
  });
}
