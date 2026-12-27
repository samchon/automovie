import type {
  AutoMovieBodySide,
  IAutoMovieHumanDesign,
} from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";

/**
 * Read the neutral calipers once, before a changed side can enter the survey
 * as an observation on the other. Crotch uses the shared ankle datum of
 * humanBodyLawLimbInputs. Every length here is in millimetres.
 */
export function humanDesignDimensions(
  body: IHumanBodyDefinition,
): Record<AutoMovieBodySide, Record<IAutoMovieHumanDesign.Name, number>> {
  const { measures, params: { head } } = body;
  const feet = { left: body.foot("left"), right: body.foot("right") };
  const legs = { left: body.leg("left"), right: body.leg("right") };
  const crotch: number = (legs.left.inseam +
    legs.right.inseam +
    feet.left.ankle +
    feet.right.ankle) /
    2;
  function of(
    side: AutoMovieBodySide,
  ): Record<IAutoMovieHumanDesign.Name, number> {
    const hand = body.hand(side);
    return {
      headHeight: head.height,
      faceHeight: head.faceHeight,
      faceWidth: head.faceWidth,
      eyeOpening: head.face.eyePair[side].palpebralFissureHeight,
      noseProjection: head.face.nose.protrusion,
      jawWidth: head.mandibularWidth,
      shoulderBreadth: measures.biacromialBreadth,
      pelvisBreadth: measures.bicristalBreadth,
      trunkLength: measures.cervicaleHeight - crotch,
      ...body.arm(side),
      ...legs[side],
      handLength: hand.length,
      handBreadth: hand.breadth,
      footLength: feet[side].length,
      footBreadth: feet[side].breadth,
    };
  }
  return { left: of("left"), right: of("right") };
}
