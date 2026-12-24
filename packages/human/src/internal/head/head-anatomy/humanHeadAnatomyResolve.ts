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
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";

/**
 * Every head measure of a person, supplied or derived. The body predicts the length, the
 * breadth and the girth of the head. A measure of the face or the ear that was not taken
 * is the mean of the sex, scaled by the part of this person's head along which it lies.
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
  const likely: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
    { ...readHumanMeasures(params), stature: S },
    body.sex,
  );
  const length: number = likely.headLength.value;
  const cephalicIndex: number = given.cephalicIndex ?? (100 * likely.headBreadth.value) / length;
  const { headLength: meanLength, menton: [, meanHeight] }: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[k];
  const height: number = given.height ?? length * meanHeight / meanLength;
  const sizes: Record<"length" | "breadth" | "height" | "face", number> = {
    length: length / meanLength,
    breadth: length * cephalicIndex / 100 / HUMAN_MEASURE_TABLE[body.sex].headBreadth[0]!,
    height: height / meanHeight,
    face: 1,
  };
  function of(measure: keyof typeof HUMAN_HEAD_ANATOMY_FACE): number {
    const { mean, along } = HUMAN_HEAD_ANATOMY_FACE[measure];
    return mean[k] * sizes[along];
  }
  const faceHeight: number = given.faceHeight ?? of("faceHeight");
  sizes.face = faceHeight / HUMAN_HEAD_ANATOMY_FACE.faceHeight.mean[k];
  function eye(
    side: Partial<IAutoMovieHumanEye> | undefined,
  ): IAutoMovieHumanEye {
    const { palpebralFissureLength, palpebralFissureHeight, ...detail } = side ??
      {};
    return {
      palpebralFissureLength:
        palpebralFissureLength ?? of("palpebralFissureLength"),
      palpebralFissureHeight:
        palpebralFissureHeight ?? of("palpebralFissureHeight"),
      ...detail,
    };
  }
  function ear(
    side: Partial<IAutoMovieHumanEar> | undefined,
  ): IAutoMovieHumanEar {
    const { length, breadth, protrusion, ...detail } = side ?? {};
    return ({
      length: length ?? of("earLength"),
      breadth: breadth ?? of("earBreadth"),
      protrusion: protrusion ?? of("earProtrusion"),
      ...detail,
    });
  }
  return {
    length,
    cephalicIndex,
    circumference: likely.headCircumference.value,
    height,
    faceHeight,
    faceWidth: likely.faceWidth.value,
    mandibularWidth: given.mandibularWidth ?? of("mandibularWidth"),
    minimumFrontalWidth:
      given.minimumFrontalWidth ?? of("minimumFrontalWidth"),
    // A maximum ruler separation is distinct from a lower incisor's displacement.
    mouthOpening: given.mouthOpening ?? of("mouthOpening"),
    mandibularLaterotrusion:
      given.mandibularLaterotrusion ?? of("mandibularLaterotrusion"),
    mandibularProtrusion:
      given.mandibularProtrusion ?? of("mandibularProtrusion"),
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
      ...(given.face?.eyeGlobe && {
        eyeGlobe: { left: { ...given.face.eyeGlobe.left }, right: { ...given.face.eyeGlobe.right } },
      }),
      ...(given.face?.eyeTurn && { eyeTurn: given.face.eyeTurn }),
      ...(given.face?.gains && { gains: given.face.gains }),
      intercanthalWidth:
        given.face?.intercanthalWidth ?? of("intercanthalWidth"),
      nose: {
        ...given.face?.nose,
        width: given.face?.nose?.width ?? of("noseWidth"),
        height: given.face?.nose?.height ?? of("noseHeight"),
        protrusion: given.face?.nose?.protrusion ?? of("noseProtrusion"),
      },
      mouth: {
        ...given.face?.mouth,
        width: given.face?.mouth?.width ?? of("mouthWidth"),
        upperVermilionHeight:
          given.face?.mouth?.upperVermilionHeight ??
          of("upperVermilionHeight"),
        lowerVermilionHeight:
          given.face?.mouth?.lowerVermilionHeight ??
          of("lowerVermilionHeight"),
      },
    },
    earPair: {
      left: ear(given.earPair?.left),
      right: ear(given.earPair?.right),
    },
  };
}
