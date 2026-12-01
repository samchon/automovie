import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HumanPopulationAccess } from "./HumanPopulationAccess";
import { HumanPopulationConditional } from "./HumanPopulationConditional";
import type { HumanPopulationSurvey } from "./HumanPopulationSurvey";

/*
 * How a body measure reads from the survey: directly where the survey measures
 * its definition, through an anchor where it does not.
 */
export namespace HumanPopulationAnchors {
  /*
   * A body measure the survey measures by its definition.
   */
  export type Direct = readonly [
    Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">,
    HumanPopulationSurvey.Variable,
  ];

  /*
   * A body measure the survey does not measure by its definition.
   */
  export type Anchored =
    | "backNeckToWaist"
    | "acrossBackShoulderWidth"
    | "highHipCircumference"
    | "upperArmCircumference"
    | "forearmCircumference"
    | "inseam";

  /*
   * An anchored head, ear or hand input.
   */
  export type Part = "earBreadth" | "thumbLength" | "vertexToNasion";

  /*
   * A trajectory the survey does not measure by its definition, carried by the
   * surveyed measure nearest it: the trajectory is that measure times the ratio the
   * sex's reference people show between their trajectory and the measure the survey
   * expects of them given their own surveyed inputs.
   */
  export interface IAnchor {
    /*
     * The surveyed measure that carries the trajectory.
     */
    proxy: HumanPopulationSurvey.Variable;

    /*
     * The reference's surveyed inputs the proxy is expected from.
     */
    given: HumanPopulationSurvey.Variable[];

    /*
     * The trajectory on a reference.
     */
    read: (p: IAutoMovieHumanParameters) => number;
  }

  /*
   * Body measures whose definition the survey measures: the field and its
   * measure.
   */
  export const DIRECT: readonly Direct[] = [
    ["stature", "stature"],
    ["biacromialBreadth", "biacromial"],
    ["chestCircumference", "chest"],
    ["bustPointWidth", "bustSpan"],
    ["underbustCircumference", "underbust"],
    ["sideNeckToBustPoint", "neckToBustPoint"],
    ["waistCircumference", "waist"],
    ["hipCircumference", "buttock"],
    ["neckBaseCircumference", "neckBase"],
    ["neckCircumference", "neck"],
    ["upperArmLength", "acromionRadiale"],
    ["forearmLength", "radialeStylion"],
    ["elbowCircumference", "elbow"],
    ["wristCircumference", "wrist"],
    ["thighCircumference", "thigh"],
    ["kneeCircumference", "knee"],
    ["calfCircumference", "calf"],
    ["handCircumference", "handCircumference"],
  ];

  /*
   * Body measures carried by an anchor.
   */
  export const ANCHORED: readonly Anchored[] = [
    "backNeckToWaist",
    "acrossBackShoulderWidth",
    "highHipCircumference",
    "upperArmCircumference",
    "forearmCircumference",
    "inseam",
  ];
  /*
   * Each anchored trajectory and its carrier.
   */
  export const ANCHORS: Record<ANCHORSEntry, IAnchor> = {
    // Neck to waist over the natural waist back length (cervicale to waist).
    backNeckToWaist: {
      proxy: "waistBackLength",
      given: ["stature"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.measures(p).backNeckToWaist,
    },

    // Across shoulder over the biacromial breadth.
    acrossBackShoulderWidth: {
      proxy: "biacromial",
      given: ["stature", "chest"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.measures(p).acrossBackShoulderWidth,
    },

    // High hip over the omphalion girth, the survey's girth between waist and hip.
    highHipCircumference: {
      proxy: "omphalionWaist",
      given: ["waist", "buttock"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.measures(p).highHipCircumference,
    },

    // Relaxed upper-arm girth over the flexed biceps girth.
    upperArmCircumference: {
      proxy: "bicepsFlexed",
      given: ["elbow", "wrist", "chest"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.measures(p).upperArmCircumference,
    },

    // Relaxed forearm girth over the flexed forearm girth.
    forearmCircumference: {
      proxy: "forearmFlexed",
      given: ["elbow", "wrist"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.measures(p).forearmCircumference,
    },

    // Inseam trajectory over crotch height.
    inseam: {
      proxy: "crotchHeight",
      given: ["stature"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.measures(p).inseam,
    },

    // The ear's breadth from otobasion superius over the survey's ear breadth.
    earBreadth: {
      proxy: "earBreadth",
      given: ["earLength"],
      read: (p: IAutoMovieHumanParameters): number =>
        (p.head.earPair.left.breadth + p.head.earPair.right.breadth) / 2,
    },

    // Thumb length over hand length.
    thumbLength: {
      proxy: "handLength",
      given: ["handLength"],
      read: (p: IAutoMovieHumanParameters): number =>
        HumanPopulationAccess.hands(p)[0]!.thumbLength,
    },

    // The head's height above nasion over head length.
    vertexToNasion: {
      proxy: "headLength",
      given: ["headLength"],
      read: (p: IAutoMovieHumanParameters): number =>
        p.head.height - p.head.faceHeight,
    },
  };

  /*
   * The mean ratio of an anchored trajectory to the survey's expectation of its
   * carrier on the sex's references.
   * Parameter sex: The surveyed sex.
   * Parameter a: The anchor.
   * Returns: The ratio the trajectory takes over its carrier.
   */
  export function ratio(sex: HumanPopulationSurvey.Sex, a: IAnchor): number {
    const refs: IAutoMovieHumanParameters[] =
      HumanPopulationAccess.REFERENCES[sex];

    return (
      refs.reduce((s: number, p: IAutoMovieHumanParameters): number => {
        const known: HumanPopulationConditional.IKnown[] = a.given.map(
          (
            v: HumanPopulationSurvey.Variable,
          ): HumanPopulationConditional.IKnown => ({
            index: HumanPopulationConditional.index(v),
            value: surveyed(p, v),
          }),
        );
        const target: number = HumanPopulationConditional.index(a.proxy);
        const expected: number =
          known.find(
            ({ index }: HumanPopulationConditional.IKnown): boolean =>
              index === target,
          )?.value ??
          HumanPopulationConditional.moments(sex, known, target).mean;

        return s + a.read(p) / expected;
      }, 0) / refs.length
    );
  }

  /*
   * The alternatives of `ANCHORSEntry`'s site.
   */
  type ANCHORSEntry = Anchored | Part;

  /*
   * A reference's surveyed input.
   * Parameter p: The reference's inputs.
   * Parameter v: The surveyed measure.
   * Returns: The input that stands for the measure.
   */
  function surveyed(
    p: IAutoMovieHumanParameters,
    v: HumanPopulationSurvey.Variable,
  ): number {
    const k: IAutoMovieHumanBodyMeasures = HumanPopulationAccess.measures(p);
    const table: Partial<Record<HumanPopulationSurvey.Variable, () => number>> =
      {
        stature: (): number => k.stature,
        chest: (): number => k.chestCircumference,
        waist: (): number => k.waistCircumference,
        buttock: (): number => k.hipCircumference,
        elbow: (): number => k.elbowCircumference,
        wrist: (): number => k.wristCircumference,
        earLength: (): number =>
          (p.head.earPair.left.length + p.head.earPair.right.length) / 2,
        handLength: (): number => HumanPopulationAccess.hands(p)[0]!.handLength,
        headLength: (): number => p.head.length,
      };

    return table[v]!();
  }
}
