import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { humanTrunkPathsPoint } from "../trunk-paths/humanTrunkPathsPoint";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanBreastDomeCreate } from "../../chest/breast-dome/humanBreastDomeCreate";
import { humanBreastFootprintCreate } from "../../chest/breast-footprint/humanBreastFootprintCreate";
import { humanBreastFrameCreate } from "../../chest/breast-frame/humanBreastFrameCreate";
import { humanTrunkFeaturesPhaseAt } from "./humanTrunkFeaturesPhaseAt";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";


/**
 * The breast's dome in its own frame.
 *
 * @param col The column.
 * @param sites The landmark heights and tapes.
 * @returns The left breast as a height field.
 */
export function humanTrunkFeaturesBreastDome(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieHumanTrunkFeature {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.bust);
  const controls: number[] = humanTrunkRingControls(s);
  const lateral: number = Math.min(0.8 * s.width, sites.bustSpan / 2);

  // The breast's own frame stands on the wall at the bust point, along the wall's normal.
  const apex: [number, number, number] = humanTrunkPathsPoint(
    s,
    [],
    lateral,
    "front",
    controls,
  );
  const j: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      humanTrunkFeaturesPhaseAt(controls, "front", lateral),
    );
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    humanBreastFrameCreate({ apex, tangent: [j[2], j[3]] });

  return humanBreastDomeCreate({
    frame,
    footprint: humanBreastFootprintCreate(
      lateral,
      sites.bust - sites.fold,
    ),
    projection: sites.projection,
  });
}
