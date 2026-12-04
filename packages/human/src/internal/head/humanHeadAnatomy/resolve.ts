import type { IAutoMovieAffineCoefficients, IAutoMovieHumanBodyMeasures, IAutoMovieHumanEar, IAutoMovieHumanEye, IAutoMovieHumanHeadAnatomy, IAutoMovieHumanHeadIdentity, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";

import { HEAD_LENGTH_ON_STATURE } from "./HEAD_LENGTH_ON_STATURE";
import { HEAD_BREADTH_ON_STATURE } from "./HEAD_BREADTH_ON_STATURE";
import { HEAD_CIRCUMFERENCE_ON_STATURE } from "./HEAD_CIRCUMFERENCE_ON_STATURE";
import { FACE_WIDTH_ON_STATURE } from "./FACE_WIDTH_ON_STATURE";
import { STATURE_OVER_HEAD_HEIGHT } from "./STATURE_OVER_HEAD_HEIGHT";
import { FACE } from "./FACE";
import { EAR } from "./EAR";

export function resolve(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanHeadIdentity {
  const body: IAutoMovieHumanBodyMeasures =
    AutoMovieHumanBodyAnatomy.resolve(params);
  const k: 0 | 1 = body.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const S: number = body.stature;
  const given: IAutoMovieHumanHeadAnatomy.IInput = params.head ?? {};
  function of(pair: readonly [number, number]): number {
    return pair[k];
  }
  function line(
    fit: readonly [
      IAutoMovieAffineCoefficients,
      IAutoMovieAffineCoefficients,
    ],
  ): number {
    return fit[k].a + fit[k].b * S;
  }
  const length: number = given.length ?? line(HEAD_LENGTH_ON_STATURE);
  function eye(
    side: Partial<IAutoMovieHumanEye> | undefined,
  ): IAutoMovieHumanEye {
    return ({
    palpebralFissureLength:
      side?.palpebralFissureLength ?? of(FACE.palpebralFissureLength),
    palpebralFissureHeight:
      side?.palpebralFissureHeight ?? of(FACE.palpebralFissureHeight),
  });
  }
  function ear(
    side: Partial<IAutoMovieHumanEar> | undefined,
  ): IAutoMovieHumanEar {
    return ({
      length: side?.length ?? of(EAR.length),
      breadth: side?.breadth ?? of(EAR.breadth),
      protrusion: side?.protrusion ?? of(EAR.protrusion),
    });
  }
  return {
    length,
    cephalicIndex:
      given.cephalicIndex ?? (100 * line(HEAD_BREADTH_ON_STATURE)) / length,
    circumference: given.circumference ?? line(HEAD_CIRCUMFERENCE_ON_STATURE),
    height: given.height ?? S / STATURE_OVER_HEAD_HEIGHT,
    faceHeight: given.faceHeight ?? of(FACE.faceHeight),
    faceWidth: given.faceWidth ?? line(FACE_WIDTH_ON_STATURE),
    mandibularWidth: given.mandibularWidth ?? of(FACE.mandibularWidth),
    minimumFrontalWidth:
      given.minimumFrontalWidth ?? of(FACE.minimumFrontalWidth),
    mouthOpening: given.mouthOpening ?? of(FACE.mouthOpening),
    mandibularLaterotrusion:
      given.mandibularLaterotrusion ?? of(FACE.mandibularLaterotrusion),
    // The person's own measured face inputs pass through when given; absent, each reader keeps its documented default law.
    ...(given.bitragionMentonArc !== undefined
      ? { bitragionMentonArc: Number(given.bitragionMentonArc) }
      : {}),
    ...(given.bitragionSubnasaleArc !== undefined
      ? { bitragionSubnasaleArc: Number(given.bitragionSubnasaleArc) }
      : {}),
    ...(given.submentalInclination !== undefined
      ? { submentalInclination: Number(given.submentalInclination) }
      : {}),
    ...(given.subnasaleAheadOfGlabella !== undefined
      ? { subnasaleAheadOfGlabella: Number(given.subnasaleAheadOfGlabella) }
      : {}),
    ...(given.glabellaAheadOfNasion !== undefined
      ? { glabellaAheadOfNasion: Number(given.glabellaAheadOfNasion) }
      : {}),
    ...(given.glabellaAboveNasion !== undefined
      ? { glabellaAboveNasion: Number(given.glabellaAboveNasion) }
      : {}),
    ...(given.pogonionAheadOfGlabella !== undefined
      ? { pogonionAheadOfGlabella: Number(given.pogonionAheadOfGlabella) }
      : {}),
    ...(given.pogonionAboveMenton !== undefined
      ? { pogonionAboveMenton: Number(given.pogonionAboveMenton) }
      : {}),
    ...(given.tragionNasionDepth !== undefined
      ? { tragionNasionDepth: Number(given.tragionNasionDepth) }
      : {}),
    ...(given.tragionSubnasaleDepth !== undefined
      ? { tragionSubnasaleDepth: Number(given.tragionSubnasaleDepth) }
      : {}),
    ...(given.tragionGnathionDepth !== undefined
      ? { tragionGnathionDepth: Number(given.tragionGnathionDepth) }
      : {}),
    ...(given.upperLipProtrusion !== undefined
      ? { upperLipProtrusion: Number(given.upperLipProtrusion) }
      : {}),
    ...(given.lowerLipProtrusion !== undefined
      ? { lowerLipProtrusion: Number(given.lowerLipProtrusion) }
      : {}),
    ...(given.bitragionBreadth !== undefined
      ? { bitragionBreadth: Number(given.bitragionBreadth) }
      : {}),
    ...(given.nasalBridgeLength !== undefined
      ? { nasalBridgeLength: Number(given.nasalBridgeLength) }
      : {}),
    ...(given.tragionTopOfHead !== undefined
      ? { tragionTopOfHead: Number(given.tragionTopOfHead) }
      : {}),
    ...(given.upperFacialHeight !== undefined
      ? { upperFacialHeight: Number(given.upperFacialHeight) }
      : {}),
    ...(given.upperLipHeight !== undefined
      ? { upperLipHeight: Number(given.upperLipHeight) }
      : {}),
    ...(given.bitragionCoronalArc !== undefined
      ? { bitragionCoronalArc: Number(given.bitragionCoronalArc) }
      : {}),
    ...(given.cervicalArrowApexBehindTragion !== undefined
      ? {
          cervicalArrowApexBehindTragion: Number(
            given.cervicalArrowApexBehindTragion,
          ),
        }
      : {}),
    ...(given.cervicalArrowApexBelowTragion !== undefined
      ? {
          cervicalArrowApexBelowTragion: Number(
            given.cervicalArrowApexBelowTragion,
          ),
        }
      : {}),
    face: {
      eyePair: {
        left: eye(given.face?.eyePair?.left),
        right: eye(given.face?.eyePair?.right),
      },
      intercanthalWidth:
        given.face?.intercanthalWidth ?? of(FACE.intercanthalWidth),
      nose: {
        width: given.face?.nose?.width ?? of(FACE.noseWidth),
        height: given.face?.nose?.height ?? of(FACE.noseHeight),
        protrusion: given.face?.nose?.protrusion ?? of(FACE.noseProtrusion),
      },
      mouth: {
        width: given.face?.mouth?.width ?? of(FACE.mouthWidth),
        upperVermilionHeight:
          given.face?.mouth?.upperVermilionHeight ??
          of(FACE.upperVermilionHeight),
        lowerVermilionHeight:
          given.face?.mouth?.lowerVermilionHeight ??
          of(FACE.lowerVermilionHeight),
      },
    },
    earPair: {
      left: ear(given.earPair?.left),
      right: ear(given.earPair?.right),
    },
  };
}
