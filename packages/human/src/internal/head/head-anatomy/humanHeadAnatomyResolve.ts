import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanEar,
  IAutoMovieHumanError,
  IAutoMovieHumanEye,
  IAutoMovieHumanHeadAnatomy,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_FACE_GROWTH } from "../../measure-estimate/HUMAN_FACE_GROWTH";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";
import { estimateHumanHeadProfile } from "./estimateHumanHeadProfile";
import { shareHumanHeadMean } from "./shareHumanHeadMean";

/**
 * What the breadth of the jaw follows, women then men.
 *
 * With each share of the adult stature that a person lacks, the jaw lacks this share of its adult breadth, from the same means as
 * `HUMAN_FACE_GROWTH`. What the person's own face differs from its growth, the jaw follows by the correlation of the two among
 * adults, 0.40 and 0.37, times the ratio of their relative spreads (Lewin and Hedegård 1970; the face's own from `HUMAN_MEASURE_TABLE`).
 */
const JAW: Readonly<Record<"growth" | "own", readonly [women: number, men: number]>> = {
  growth: [0.389, 0.402],
  own: [0.56, 0.516],
};

/**
 * Every head measure of a person, supplied or derived. The body predicts the length, the
 * breadth and the girth of the head. In the age range of the adult survey
 * observed dimensions predict associated facial measures. The remaining
 * estimates scale with growth and the corresponding parts of the head.
 *
 * @param params Public input.
 * @param body Body measures from this input when already available.
 * @param findings Receives unusual combinations of stated head measures.
 * @returns The complete head identity, millimetres and the dimensionless index.
 */
export function humanHeadAnatomyResolve(
  params: IAutoMovieHumanParameters,
  body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params),
  findings?: IAutoMovieHumanError[],
): IAutoMovieHumanHeadIdentity {
  const k: 0 | 1 = body.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const S: number = body.stature;
  const given: IAutoMovieHumanHeadAnatomy.IInput = params.head ?? {};
  const stated: Partial<IAutoMovieHumanHeadIdentity> =
    Object.fromEntries(
      Object.entries(given).filter(([, value]) => value !== undefined),
    ) as Partial<IAutoMovieHumanHeadIdentity>;
  // The joint survey is needed only for a missing observation.
  // Use the same positive, finite domain as readHumanMeasures. A
  // supplied head still goes through the facial consistency checks.
  let survey: ReturnType<typeof estimateHumanMeasures> | undefined;
  const likely = (name: "headLength" | "headBreadth" | "headCircumference" | "faceWidth"): number => {
    survey ??= estimateHumanMeasures(
      { ...readHumanMeasures(params), stature: S },
      body.sex,
      params.body.ageYears,
    );
    return survey[name].value;
  };
  const observed = (value: number | undefined, name: "headLength" | "headCircumference" | "faceWidth"): number =>
    typeof value === "number" && value > 0 && value < Infinity ? value : likely(name);
  const length = observed(given.length, "headLength");
  const cephalicIndex: number = given.cephalicIndex ?? (100 * likely("headBreadth")) / length;
  const { headLength: [meanLength], headBreadth: [meanBreadth], faceWidth: [meanFace], stature: [meanStature] } = HUMAN_MEASURE_TABLE[body.sex];
  const profile = estimateHumanHeadProfile(given, params.body.ageYears, k, findings);
  const jaw = given.mandibularWidth ?? profile.mandibularWidth;
  const { menton: [, meanHeight] }: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[k];
  const height: number = given.height ?? length * meanHeight / meanLength!;
  const sizes: Record<"length" | "breadth" | "height" | "face" | "jaw", number> = {
    jaw: 1,
    length: length / meanLength!,
    breadth: length * cephalicIndex / 100 / meanBreadth!,
    height: height / meanHeight,
    face: 1,
  };
  function of(measure: keyof typeof HUMAN_HEAD_ANATOMY_FACE): number {
    const { mean, along } = HUMAN_HEAD_ANATOMY_FACE[measure];
    return mean[k] * sizes[along];
  }
  if (jaw === undefined) {
    const lack = 1 - S / meanStature!;
    const width = observed(given.faceWidth, "faceWidth");
    sizes.jaw = 1 - JAW.growth[k] * lack + JAW.own[k] * (width / meanFace! - 1 + HUMAN_FACE_GROWTH[body.sex] * lack);
  }
  const faceHeight: number = given.faceHeight ??
    profile.faceHeight ??
    of("faceHeight");
  sizes.face = faceHeight / HUMAN_HEAD_ANATOMY_FACE.faceHeight.mean[k];
  function eye(
    side: Partial<IAutoMovieHumanEye> | undefined,
  ): IAutoMovieHumanEye {
    const {
      palpebralFissureLength = of("palpebralFissureLength"),
      // An eye is as round as those on which both its height and its length were measured.
      palpebralFissureHeight = shareHumanHeadMean(body.sex, "palpebralFissureHeight", "lidFissureLength") *
        palpebralFissureLength,
      ...detail
    } = side ?? {};
    return { palpebralFissureLength, palpebralFissureHeight, ...detail };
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
    // A measure that no estimate stands for passes through where it was taken. Its reader keeps a law for the rest.
    ...stated,
    length,
    cephalicIndex,
    circumference: observed(given.circumference, "headCircumference"),
    height,
    faceHeight,
    faceWidth: given.faceWidth ?? profile.faceWidth ?? likely("faceWidth"),
    mandibularWidth: jaw ?? of("mandibularWidth"),
    minimumFrontalWidth:
      given.minimumFrontalWidth ?? profile.minimumFrontalWidth ?? of("minimumFrontalWidth"),
    // A maximum ruler separation is distinct from a lower incisor's displacement.
    mouthOpening: given.mouthOpening ?? of("mouthOpening"),
    mandibularLaterotrusion:
      given.mandibularLaterotrusion ?? of("mandibularLaterotrusion"),
    mandibularProtrusion:
      given.mandibularProtrusion ?? of("mandibularProtrusion"),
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
