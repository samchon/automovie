import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanEar,
  IAutoMovieHumanEye,
  IAutoMovieHumanHeadAnatomy,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import { HUMAN_HEAD_ANATOMY_EAR } from "./HUMAN_HEAD_ANATOMY_EAR";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";
import { HUMAN_HEAD_ANATOMY_STATURE_OVER_HEAD_HEIGHT } from "./HUMAN_HEAD_ANATOMY_STATURE_OVER_HEAD_HEIGHT";

/**
 * Every head measure of a person, supplied or derived.
 *
 * @param params Public input.
 * @param body Body measures from this input when already available.
 * @returns The complete head identity, millimetres and the dimensionless index.
 */
export function humanHeadAnatomyResolve(
  params: IAutoMovieHumanParameters,
  body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params),
): IAutoMovieHumanHeadIdentity {
  const k: 0 | 1 = body.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const S: number = body.stature;
  const given: IAutoMovieHumanHeadAnatomy.IInput = params.head ?? {};
  function of(pair: readonly [number, number]): number {
    return pair[k];
  }
  const likely: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
    { ...readHumanMeasures(params), stature: S },
    body.sex,
  );
  const length: number = likely.headLength.value;
  function eye(
    side: Partial<IAutoMovieHumanEye> | undefined,
  ): IAutoMovieHumanEye {
    const { palpebralFissureLength, palpebralFissureHeight, ...detail } = side ??
      {};
    return {
      palpebralFissureLength:
        palpebralFissureLength ?? of(HUMAN_HEAD_ANATOMY_FACE.palpebralFissureLength),
      palpebralFissureHeight:
        palpebralFissureHeight ?? of(HUMAN_HEAD_ANATOMY_FACE.palpebralFissureHeight),
      ...detail,
    };
  }
  function ear(
    side: Partial<IAutoMovieHumanEar> | undefined,
  ): IAutoMovieHumanEar {
    const { length, breadth, protrusion, ...detail } = side ?? {};
    return ({
      length: length ?? of(HUMAN_HEAD_ANATOMY_EAR.length),
      breadth: breadth ?? of(HUMAN_HEAD_ANATOMY_EAR.breadth),
      protrusion: protrusion ?? of(HUMAN_HEAD_ANATOMY_EAR.protrusion),
      ...detail,
    });
  }
  return {
    length,
    cephalicIndex:
      given.cephalicIndex ?? (100 * likely.headBreadth.value) / length,
    circumference: likely.headCircumference.value,
    height: given.height ?? S / HUMAN_HEAD_ANATOMY_STATURE_OVER_HEAD_HEIGHT,
    faceHeight: given.faceHeight ?? of(HUMAN_HEAD_ANATOMY_FACE.faceHeight),
    faceWidth: likely.faceWidth.value,
    mandibularWidth: given.mandibularWidth ?? of(HUMAN_HEAD_ANATOMY_FACE.mandibularWidth),
    minimumFrontalWidth:
      given.minimumFrontalWidth ?? of(HUMAN_HEAD_ANATOMY_FACE.minimumFrontalWidth),
    // Legacy defaults use the age-18 group of Verkouteren et al. (2022).
    // Only supplied limits are personal observations. A maximum ruler
    // separation is distinct from a lower incisor's displacement.
    mouthOpening: given.mouthOpening ?? of(HUMAN_HEAD_ANATOMY_FACE.mouthOpening),
    mandibularLaterotrusion:
      given.mandibularLaterotrusion ?? of(HUMAN_HEAD_ANATOMY_FACE.mandibularLaterotrusion),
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
    ...(given.exocanthionBelowNasion !== undefined
      ? { exocanthionBelowNasion: Number(given.exocanthionBelowNasion) }
      : {}),
    ...(given.interpupillaryDistance !== undefined
      ? { interpupillaryDistance: Number(given.interpupillaryDistance) }
      : {}),
    ...(given.corneaBehindNasion !== undefined
      ? { corneaBehindNasion: Number(given.corneaBehindNasion) }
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
      ...(given.face?.eyeGlobe && { eyeGlobe: given.face.eyeGlobe }),
      intercanthalWidth:
        given.face?.intercanthalWidth ?? of(HUMAN_HEAD_ANATOMY_FACE.intercanthalWidth),
      nose: {
        ...given.face?.nose,
        width: given.face?.nose?.width ?? of(HUMAN_HEAD_ANATOMY_FACE.noseWidth),
        height: given.face?.nose?.height ?? of(HUMAN_HEAD_ANATOMY_FACE.noseHeight),
        protrusion: given.face?.nose?.protrusion ?? of(HUMAN_HEAD_ANATOMY_FACE.noseProtrusion),
      },
      mouth: {
        ...given.face?.mouth,
        width: given.face?.mouth?.width ?? of(HUMAN_HEAD_ANATOMY_FACE.mouthWidth),
        upperVermilionHeight:
          given.face?.mouth?.upperVermilionHeight ??
          of(HUMAN_HEAD_ANATOMY_FACE.upperVermilionHeight),
        lowerVermilionHeight:
          given.face?.mouth?.lowerVermilionHeight ??
          of(HUMAN_HEAD_ANATOMY_FACE.lowerVermilionHeight),
      },
    },
    earPair: {
      left: ear(given.earPair?.left),
      right: ear(given.earPair?.right),
    },
  };
}
