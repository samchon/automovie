import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanBreastDome } from "../../../generation/AutoMovieHumanBreastDome";
import { AutoMovieHumanBreastFootprint } from "../../../generation/AutoMovieHumanBreastFootprint";
import { AutoMovieHumanBreastFrame } from "../../../generation/AutoMovieHumanBreastFrame";
import { AutoMovieHumanTrunkPaths } from "../../../generation/AutoMovieHumanTrunkPaths";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { phaseAt } from "./phaseAt";

export function breastDome(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieHumanTrunkFeature {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.bust);
  const controls: number[] = AutoMovieHumanTrunkRing.controls(s);
  const lateral: number = Math.min(0.8 * s.width, sites.bustSpan / 2);

  // The breast's own frame stands on the wall at the bust point, along the wall's normal.
  const apex: [number, number, number] = AutoMovieHumanTrunkPaths.point(
    s,
    [],
    lateral,
    "front",
    controls,
  );
  const j: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(
      controls,
      AutoMovieHumanTrunkQuadrant.ORDER,
      phaseAt(controls, "front", lateral),
    );
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    AutoMovieHumanBreastFrame.create({ apex, tangent: [j[2], j[3]] });

  return AutoMovieHumanBreastDome.create({
    frame,
    footprint: AutoMovieHumanBreastFootprint.create(
      lateral,
      sites.bust - sites.fold,
    ),
    projection: sites.projection,
  });
}
