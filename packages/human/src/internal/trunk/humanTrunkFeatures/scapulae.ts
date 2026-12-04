import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkSection, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanScapularMass } from "../../../generation/AutoMovieHumanScapularMass";
import { AutoMovieHumanSternalNotch } from "../../../generation/AutoMovieHumanSternalNotch";
import { AutoMovieHumanTrunkPaths } from "../../../generation/AutoMovieHumanTrunkPaths";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { phaseAt } from "./phaseAt";
import { baseSurface } from "./baseSurface";

export function scapulae(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.axilla);
  const controls: number[] = AutoMovieHumanTrunkRing.controls(s);

  // The mass's centre lies midway between the blade's borders on the back wall.
  const lateral: number =
    ((AutoMovieHumanScapularMass.MEDIAL + AutoMovieHumanScapularMass.OUTER) /
      2) *
    s.width;
  const centre: [number, number, number] = AutoMovieHumanTrunkPaths.point(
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

  return AutoMovieHumanScapularMass.create({
    centre,
    tangent: [j[2], j[3]],
    width: s.width,
    span: sites.span,
    phaseOf: (z: number): number =>
      phaseAt(controls, "back", Math.min(0.97 * s.width, Math.max(0, z))),
    base: baseSurface(col),
    ceiling: sites.neck - AutoMovieHumanSternalNotch.CLEARANCE,
  });
}
