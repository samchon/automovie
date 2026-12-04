import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanGlutealDome } from "../../../generation/AutoMovieHumanGlutealDome";
import { AutoMovieHumanGlutealFrame } from "../../../generation/AutoMovieHumanGlutealFrame";
import { AutoMovieHumanTrunkPaths } from "../../../generation/AutoMovieHumanTrunkPaths";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { phaseAt } from "./phaseAt";

export function glutealDome(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieHumanTrunkFeature {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.buttock);
  const controls: number[] = AutoMovieHumanTrunkRing.controls(s);

  // The gluteal mass's own frame stands on the back wall at the buttock point.
  const lateral: number = AutoMovieHumanGlutealDome.LATERAL * s.width;
  const apex: [number, number, number] = AutoMovieHumanTrunkPaths.point(
    s,
    [],
    lateral,
    "back",
    controls,
  );
  const j: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(
      controls,
      AutoMovieHumanTrunkQuadrant.ORDER,
      phaseAt(controls, "back", lateral),
    );
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    AutoMovieHumanGlutealFrame.create({ apex, tangent: [j[2], j[3]] });

  return AutoMovieHumanGlutealDome.create({
    frame,
    width: s.width,
    lower: sites.buttock - sites.crotch,
    upper: Math.max(10, sites.iliocristale - sites.buttock),
    projection: sites.buttockProjection,
  });
}
