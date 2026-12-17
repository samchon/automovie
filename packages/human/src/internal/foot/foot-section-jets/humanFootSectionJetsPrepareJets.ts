import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootArc,
  IAutoMovieHumanFootSectionJets,
} from "@automovie/interface";

import { humanFootEdgeHandoverPrepareCorner } from "../foot-edge-handover/humanFootEdgeHandoverPrepareCorner";
import { humanFootEdgeHandoverTangent } from "../foot-edge-handover/humanFootEdgeHandoverTangent";
import { humanFootJunctionCurvature } from "../foot-junction/humanFootJunctionCurvature";

/** Prepare the heel corner before reading the jets of a section's five points. */
export function humanFootSectionJetsPrepareJets(
  corner: number,
): (
  input: IAutoMovieHumanFootSectionJets.IInput,
) => IAutoMovieHumanFootSectionJets.IJets {
  const weight: (height: number) => number =
    humanFootEdgeHandoverPrepareCorner(corner);
  return (
    input: IAutoMovieHumanFootSectionJets.IInput,
  ): IAutoMovieHumanFootSectionJets.IJets =>
    readJets(input, weight);
}

function readJets(
  input: IAutoMovieHumanFootSectionJets.IInput,
  weight: (height: number) => number,
): IAutoMovieHumanFootSectionJets.IJets {
  const p: IAutoMovieHumanFootSectionJets.IPoints = input.points;
  const right: AutoMovieVector2Tuple = [1, 0];
  const down: AutoMovieVector2Tuple = [0, -1];
  const up: AutoMovieVector2Tuple = [0, 1];
  function jet(
    point: AutoMovieVector2Tuple,
    tangent: AutoMovieVector2Tuple,
    curvature: number,
  ): IAutoMovieHumanFootArc.IJet {
    return ({ point, tangent, curvature });
  }

  // The contact edges leave the floor round the heel's corner.
  const lateral: number = weight(input.heights.lateral);
  const tl: AutoMovieVector2Tuple = humanFootEdgeHandoverTangent(
    lateral,
    p.lateral,
    p.contactLateral,
    p.contactMedial,
  );
  const medial: number = weight(input.heights.medial);
  const tm: AutoMovieVector2Tuple = humanFootEdgeHandoverTangent(
    medial,
    p.contactLateral,
    p.contactMedial,
    p.medial,
  );

  return {
    crest: jet(
      p.crest,
      right,
      humanFootJunctionCurvature(p.crest, right, [
        p.lateral,
        p.medial,
      ]),
    ),
    lateral: jet(
      p.lateral,
      down,
      humanFootJunctionCurvature(p.lateral, down, [
        p.crest,
        p.contactLateral,
      ]),
    ),
    medial: jet(
      p.medial,
      up,
      humanFootJunctionCurvature(p.medial, up, [
        p.contactMedial,
        p.crest,
      ]),
    ),
    contactLateral: jet(
      p.contactLateral,
      tl,
      lateral *
        humanFootJunctionCurvature(p.contactLateral, tl, [
          p.lateral,
          p.contactMedial,
        ]),
    ),
    contactMedial: jet(
      p.contactMedial,
      tm,
      medial *
        humanFootJunctionCurvature(p.contactMedial, tm, [
          p.contactLateral,
          p.medial,
        ]),
    ),
  };
}
