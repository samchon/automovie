import { AutoMovieHumanBodyAnatomy, AutoMovieHumanSex } from "@automovie/human";
import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanEar,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanEye,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { HumanPopulationAccess } from "./HumanPopulationAccess";
import { HumanPopulationConditional } from "./HumanPopulationConditional";
import { HumanPopulationEnds } from "./HumanPopulationEnds";
import { HumanPopulationSurvey } from "./HumanPopulationSurvey";
import { HumanPopulationTapes } from "./HumanPopulationTapes";

/*
 * A population end as a full public input set, written from the end's surveyed
 * measures and published means and never from a generated or measured figure.
 */
export namespace HumanPopulationBuild {
  /*
   * An end's public inputs: body measures, head, hands and feet. A measure
   * neither surveyed nor derived from one is left to the Human's defaults.
   * Parameter end: The end.
   * Returns: The end's inputs.
   */
  export function params(
    end: HumanPopulationEnds.IEnd,
  ): IAutoMovieHumanParameters {
    return subject(end).parameters;
  }

  /** Keep mass and dimensions on the same conditional survey vector. */
  export function subject(
    end: HumanPopulationEnds.IEnd,
  ): { parameters: IAutoMovieHumanParameters; massKg: number } {
    const sex: HumanPopulationSurvey.Sex = end.sex;
    const x: Record<HumanPopulationSurvey.Variable, number> =
      HumanPopulationEnds.measures(end);

    return {
      parameters: {
        body: { anatomy: body(sex, x) },
        head: head(sex, x),
        extremities: extremities(sex, x),
      },
      massKg: x.mass,
    };
  }

  /*
   * The body measures the survey defines, the relaxed arm girths held inside
   * the domain the generator supports (the smallest woman's upper arm, 199 mm,
   * is held at 210), the inseam as crotch height over the lateral
   * malleolus (ISO 8559-1 5.7.6), and the fat percentage the end's body mass
   * index implies by Deurenberg et al.'s relation (1991: percent fat = 1.2 BMI +
   * 0.23 age - 10.8 male - 5.4) at ANSUR 1988's mean age of the sex.
   * Parameter sex: The surveyed sex.
   * Parameter x: The end's surveyed measures.
   * Returns: The body inputs.
   */
  function body(
    sex: HumanPopulationSurvey.Sex,
    x: Record<HumanPopulationSurvey.Variable, number>,
  ): IAutoMovieHumanBodyAnatomy {
    const k: BodyK = sex === "female" ? 0 : 1;
    const statureM: number = x.stature / 1000;
    const bmi: number = x.mass / (statureM * statureM);
    const anatomy: IAutoMovieHumanBodyAnatomy = {
      sex: sex === "female" ? AutoMovieHumanSex.Female : AutoMovieHumanSex.Male,
      bodyFatPercentage:
        1.2 * bmi + 0.23 * AutoMovieHumanBodyAnatomy.MEAN_AGE[k] - 10.8 * k - 5.4,
      inseam: x.crotchHeight - x.malleolusHeight,
    };
    for (const [key, v] of HumanPopulationTapes.DIRECT) anatomy[key] = x[v];
    for (const { key, flexed, ratio } of HumanPopulationTapes.RELAXED) {
      const [low, high] = HumanPopulationSurvey.DOMAIN[key]!;
      anatomy[key] = Math.min(high, Math.max(low, x[flexed] * ratio[sex]));
    }

    return anatomy;
  }

  /*
   * The head and face: the survey's head and ear measures, and the published
   * facial means scaled with the survey's face breadth (widths) or face height
   * (heights and the nasal protrusion).
   * Parameter sex: The surveyed sex.
   * Parameter x: The end's surveyed measures.
   * Returns: The head inputs.
   */
  function head(
    sex: HumanPopulationSurvey.Sex,
    x: Record<HumanPopulationSurvey.Variable, number>,
  ): IAutoMovieHumanHeadIdentity {
    const F: (typeof HumanPopulationSurvey.FACE)[HumanPopulationSurvey.Sex] =
      HumanPopulationSurvey.FACE[sex];
    // An end's measure over its sex's surveyed mean.
    function share(v: HumanPopulationSurvey.Variable): number {
      return (
        x[v] /
        HumanPopulationSurvey.SURVEY[sex].mean[
          HumanPopulationConditional.index(v)
        ]!
      );
    }
    const widths: number = share("bizygomatic");
    const heights: number = share("mentonSellion");
    const eye: IAutoMovieHumanEye = {
      palpebralFissureLength: F.fissureLength * widths,
      palpebralFissureHeight:
        F.fissureLength * widths * HumanPopulationSurvey.FISSURE[sex],
    };
    const ear: IAutoMovieHumanEar = {
      length: x.earLength,
      breadth: HumanPopulationSurvey.EAR_BREADTH[sex] * share("earBreadth"),
      protrusion: x.earProtrusion,
    };

    return {
      length: x.headLength,
      cephalicIndex: (100 * x.headBreadth) / x.headLength,
      circumference: x.headCircumference,
      height:
        F.faceHeight * heights +
        x.headLength * HumanPopulationSurvey.VERTEX[sex],
      faceHeight: F.faceHeight * heights,
      faceWidth: x.bizygomatic,
      mandibularWidth: F.mandibularWidth * widths,
      minimumFrontalWidth: F.minimumFrontalWidth * widths,
      mouthOpening: HumanPopulationSurvey.JAW[sex].opening,
      mandibularLaterotrusion: HumanPopulationSurvey.JAW[sex].laterotrusion,
      face: {
        eyePair: { left: { ...eye }, right: { ...eye } },
        intercanthalWidth: F.intercanthalWidth * widths,
        nose: {
          width: F.noseWidth * widths,
          height: F.noseHeight * heights,
          protrusion: F.noseProtrusion * heights,
        },
        mouth: {
          width: F.mouthWidth * widths,
          upperVermilionHeight: F.upperVermilion * heights,
          lowerVermilionHeight: F.lowerVermilion * heights,
        },
      },
      earPair: { left: { ...ear }, right: { ...ear } },
    };
  }

  /*
   * Both hands and both feet, which share their sex's surveyed values.
   * Parameter sex: The surveyed sex.
   * Parameter x: The end's surveyed measures.
   * Returns: The hand and foot inputs.
   */
  function extremities(
    sex: HumanPopulationSurvey.Sex,
    x: Record<HumanPopulationSurvey.Variable, number>,
  ): IAutoMovieHumanExtremityDimensions {
    const hand: HumanPopulationAccess.IHand = {
      handLength: x.handLength,
      palmLength: x.handLength * HumanPopulationSurvey.PALM[sex],
      handBreadth: x.handBreadth,
      thumbLength: x.handLength * HumanPopulationSurvey.THUMB[sex],
    };
    const foot: HumanPopulationAccess.IFoot = {
      footLength: x.footLength,
      footBreadth: x.footBreadth,
      ankleHeight: x.malleolusHeight,
    };

    return {
      hands: { left: { ...hand }, right: { ...hand } },
      feet: { left: { ...foot }, right: { ...foot } },
    };
  }
}

/*
 * The alternatives of `BodyK`'s site.
 */
type BodyK = 0 | 1;
