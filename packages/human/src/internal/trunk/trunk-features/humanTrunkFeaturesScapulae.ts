import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_SCAPULAR_MASS_MEDIAL } from "../../chest/scapular-mass/HUMAN_SCAPULAR_MASS_MEDIAL";
import { HUMAN_SCAPULAR_MASS_OUTER } from "../../chest/scapular-mass/HUMAN_SCAPULAR_MASS_OUTER";
import { humanScapularMassCreate } from "../../chest/scapular-mass/humanScapularMassCreate";
import { HUMAN_STERNAL_NOTCH_CLEARANCE } from "../../chest/sternal-notch/HUMAN_STERNAL_NOTCH_CLEARANCE";
import { humanTrunkPathsPoint } from "../trunk-paths/humanTrunkPathsPoint";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { humanTrunkFeaturesBaseSurface } from "./humanTrunkFeaturesBaseSurface";
import { humanTrunkFeaturesPhaseAt } from "./humanTrunkFeaturesPhaseAt";

/**
 * The scapular masses standing on the back's envelope at the axilla's height.
 *
 * @param col The column.
 * @param sites The landmark heights and the span.
 * @returns The left and the right window.
 */
export function humanTrunkFeaturesScapulae(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.axilla);
  const controls: number[] = humanTrunkRingControls(s);

  // The mass's centre lies midway between the blade's borders on the back wall.
  const lateral: number =
    ((HUMAN_SCAPULAR_MASS_MEDIAL + HUMAN_SCAPULAR_MASS_OUTER) /
      2) *
    s.width;
  const centre: [number, number, number] = humanTrunkPathsPoint(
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

  return humanScapularMassCreate({
    centre,
    tangent: [j[2], j[3]],
    width: s.width,
    span: sites.span,
    phaseOf: (z: number): number =>
      humanTrunkFeaturesPhaseAt(
        controls,
        "back",
        Math.min(0.97 * s.width, Math.max(0, z)),
      ),
    base: humanTrunkFeaturesBaseSurface(col),
    ceiling: sites.neck - HUMAN_STERNAL_NOTCH_CLEARANCE,
  });
}
