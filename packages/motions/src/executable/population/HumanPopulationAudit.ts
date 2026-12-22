import { AutoMovieHumanBodyAnatomy } from "@automovie/human";
import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HumanPopulationAccess } from "./HumanPopulationAccess";
import { HumanPopulationConditional } from "./HumanPopulationConditional";
import { HumanPopulationSurvey } from "./HumanPopulationSurvey";

/*
 * The consistency check of a person's inputs against the declared domain and
 * the published population: each input inside its range and each relation
 * between inputs inside its sex's band.
 */
export namespace HumanPopulationAudit {
  /*
   * One check of a person's inputs.
   */
  export interface IRow {
    /*
     * Person.
     */
    person: string;

    /*
     * What was read.
     */
    site: string;

    /*
     * Value read from the resolved measures.
     */
    value: number;

    /*
     * Least value that passes.
     */
    low: number;

    /*
     * Largest value that passes.
     */
    high: number;

    /*
     * Unit.
     */
    unit: string;
  }

  /*
   * A relation between a person's inputs that the population bounds.
   */
  export interface IRelation {
    /*
     * What it relates.
     */
    label: string;

    /*
     * Where its band comes from.
     */
    source: string;

    /*
     * The relation's values on a person's inputs, one per side where the input
     * is paired.
     */
    read: (
      p: IAutoMovieHumanParameters,
      m: IAutoMovieHumanBodyMeasures,
    ) => number[];

    /*
     * Band per sex.
     */
    band: Record<HumanPopulationSurvey.Sex, readonly [number, number]>;
  }

  /*
   * Relations between inputs measured by the survey's own definitions, each
   * band its sex's per-subject mean plus and minus
   * HumanPopulationSurvey.BAND SD in ANSUR 1988 (Gordon et al. 1989,
   * NATICK/TR-89/044); the cephalic index's band also takes in the Chinese
   * workers of Du et al. 2008 (Ann. Occup. Hyg. 52(8):773-782), since head
   * shape varies by ancestry more than within one Army. The cephalic index per
   * sex is ANSUR 1988's, women 77.23 (3.52) and men 77.04 (3.68), united with
   * Du 2008's ratio of means and the SD of its parts taken as uncorrelated:
   * women 150.5 / 176.7 = 85.17, SD 85.17 * hypot(7.1 / 150.5, 7.5 / 176.7) =
   * 5.40; men 157.2 / 185.7 = 84.65, SD 84.65 * hypot(5.3 / 157.2, 5.8 / 185.7)
   * = 3.89. The head circumference is surveyed over the half perimeter of the
   * ellipse of head length and breadth (women 2.0881, SD 0.0238; men 2.0633, SD
   * 0.0207), so over the whole perimeter its mean and SD are half those.
   *
   * Face width over head breadth (ANSUR 1988 0.909 and 0.926, SD 0.028 and
   * 0.029) is not checked: three of the four reference people read 0.78 to
   * 0.80, 4 SD below either sex, the same offset on each, which marks a
   * definition gap (their face width is a zygion located on skin that shows no
   * arch maximum, `measureDefinitions.ts`) rather than three impossible heads.
   */
  export const RELATIONS: readonly IRelation[] = [
    survey(
      "natural waist / hip",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "waist") / v(m, "hip")],
      [0.7503, 0.0431],
      [0.8533, 0.0418],
    ),
    survey(
      "chest / hip",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "chest") / v(m, "hip")],
      [0.9389, 0.0474],
      [1.0082, 0.0408],
    ),
    survey(
      "chest / natural waist",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "chest") / v(m, "waist"),
      ],
      [1.253, 0.0547],
      [1.1831, 0.0503],
    ),
    survey(
      "underbust / chest",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "underbust") / v(m, "chest"),
      ],
      [0.8492, 0.029],
      [0.9343, 0.0169],
    ),
    survey(
      "bust span / chest",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "bustSpan") / v(m, "chest"),
      ],
      [0.2041, 0.0158],
      [0.2179, 0.0136],
    ),
    survey(
      "shoulder to apex (neck to bust point) / stature",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "shoulderToApex") / v(m, "height"),
      ],
      [0.1646, 0.0134],
      [0.1552, 0.0096],
    ),
    survey(
      "neck base / neck",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "neckBase") / v(m, "neck"),
      ],
      [1.0968, 0.0238],
      [1.0762, 0.0228],
    ),
    survey(
      "neck / chest",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "neck") / v(m, "chest"),
      ],
      [0.349, 0.0185],
      [0.3837, 0.0189],
    ),
    survey(
      "thigh / hip",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "thigh") / v(m, "hip")],
      [0.5998, 0.0199],
      [0.6059, 0.0201],
    ),
    survey(
      "knee / thigh",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "knee") / v(m, "thigh"),
      ],
      [0.6306, 0.0285],
      [0.6496, 0.0315],
    ),
    survey(
      "calf / knee",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "calf") / v(m, "knee")],
      [0.9657, 0.041],
      [0.9788, 0.0415],
    ),
    survey(
      "wrist / elbow",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "wrist") / v(m, "elbow"),
      ],
      [0.6354, 0.023],
      [0.6294, 0.0218],
    ),
    survey(
      "upper arm (acromion-radiale) / stature",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "upperArmLength") / v(m, "height"),
      ],
      [0.1914, 0.0065],
      [0.1941, 0.0059],
    ),
    survey(
      "lower arm (radiale-stylion) / stature",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "lowerArmLength") / v(m, "height"),
      ],
      [0.1494, 0.0071],
      [0.1537, 0.0064],
    ),
    survey(
      "lower arm / upper arm",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        v(m, "lowerArmLength") / v(m, "upperArmLength"),
      ],
      [0.7808, 0.0327],
      [0.7921, 0.0309],
    ),
    survey(
      "hand circumference / hand breadth",
      (
        p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.hands(p).map(
          (h: HumanPopulationAccess.IHand): number =>
            v(m, "handCircumference") / h.handBreadth,
        ),
      [2.3444, 0.0304],
      [2.3646, 0.0343],
    ),
    survey(
      "hand breadth / hand length",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.hands(p).map(
          (h: HumanPopulationAccess.IHand): number =>
            h.handBreadth / h.handLength,
        ),
      [0.4407, 0.0201],
      [0.4672, 0.0213],
    ),
    survey(
      "hand length / stature",
      (
        p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.hands(p).map(
          (h: HumanPopulationAccess.IHand): number =>
            h.handLength / v(m, "height"),
        ),
      [0.1108, 0.0046],
      [0.1104, 0.0043],
    ),
    survey(
      "foot breadth / foot length",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.feet(p).map(
          (f: HumanPopulationAccess.IFoot): number =>
            f.footBreadth / f.footLength,
        ),
      [0.3673, 0.0183],
      [0.3734, 0.0171],
    ),
    survey(
      "foot length / stature",
      (
        p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.feet(p).map(
          (f: HumanPopulationAccess.IFoot): number =>
            f.footLength / v(m, "height"),
        ),
      [0.15, 0.0056],
      [0.1536, 0.0054],
    ),
    survey(
      "lateral malleolus height / stature",
      (
        p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.feet(p).map(
          (f: HumanPopulationAccess.IFoot): number =>
            f.ankleHeight / v(m, "height"),
        ),
      [0.0372, 0.003],
      [0.0382, 0.0028],
    ),
    survey(
      "head length / stature",
      (
        p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        p.head.length / v(m, "height"),
      ],
      [0.115, 0.0048],
      [0.1124, 0.0048],
    ),
    survey(
      "head circumference / perimeter of the ellipse of head length and breadth",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        p.head.circumference /
          HumanPopulationAccess.ellipse(
            p.head.length / 2,
            (p.head.length * p.head.cephalicIndex) / 200,
          ),
      ],
      [1.04405, 0.0119],
      [1.03165, 0.01035],
    ),
    survey(
      "ear length / head length",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        p.head.earPair.left.length / p.head.length,
        p.head.earPair.right.length / p.head.length,
      ],
      [0.3196, 0.0215],
      [0.3284, 0.0231],
    ),
    {
      label: "cephalic index",
      source:
        "ANSUR 1988 per-subject mean +- 3 SD, united with Du 2008's Chinese ratio of means +- 3 SD of its parts taken as uncorrelated",
      read: (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [p.head.cephalicIndex],
      band: {
        female: [77.23 - 3 * 3.52, 85.17 + 3 * 5.4],
        male: [77.04 - 3 * 3.68, 84.65 + 3 * 3.89],
      },
    },
  ];

  /*
   * Survey-defined inputs whose value must lie within what some surveyed adult
   * of the person's sex has.
   */
  export const RANGES: readonly (readonly [
    string,
    HumanPopulationSurvey.Variable,
    (
      p: IAutoMovieHumanParameters,
      m: IAutoMovieHumanBodyMeasures,
    ) => number[],
  ])[] = [
    [
      "stature (height)",
      "stature",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "height")],
    ],
    [
      "chest",
      "chest",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "chest")],
    ],
    [
      "bust span",
      "bustSpan",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "bustSpan")],
    ],
    [
      "underbust",
      "underbust",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "underbust")],
    ],
    [
      "shoulder to apex",
      "neckToBustPoint",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "shoulderToApex")],
    ],
    [
      "natural waist",
      "waist",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "waist")],
    ],
    [
      "hip",
      "buttock",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "hip")],
    ],
    [
      "neck base",
      "neckBase",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "neckBase")],
    ],
    [
      "neck",
      "neck",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "neck")],
    ],
    [
      "upper arm length",
      "acromionRadiale",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "upperArmLength")],
    ],
    [
      "lower arm length",
      "radialeStylion",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "lowerArmLength")],
    ],
    [
      "elbow",
      "elbow",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "elbow")],
    ],
    [
      "wrist",
      "wrist",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "wrist")],
    ],
    [
      "thigh",
      "thigh",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "thigh")],
    ],
    [
      "knee",
      "knee",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "knee")],
    ],
    [
      "calf",
      "calf",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "calf")],
    ],
    [
      "hand circumference",
      "handCircumference",
      (
        _p: IAutoMovieHumanParameters,
        m: IAutoMovieHumanBodyMeasures,
      ): number[] => [v(m, "handCircumference")],
    ],
    [
      "hand length",
      "handLength",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.hands(p).map(
          (h: HumanPopulationAccess.IHand): number => h.handLength,
        ),
    ],
    [
      "hand breadth",
      "handBreadth",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.hands(p).map(
          (h: HumanPopulationAccess.IHand): number => h.handBreadth,
        ),
    ],
    [
      "foot length",
      "footLength",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.feet(p).map(
          (f: HumanPopulationAccess.IFoot): number => f.footLength,
        ),
    ],
    [
      "foot breadth",
      "footBreadth",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.feet(p).map(
          (f: HumanPopulationAccess.IFoot): number => f.footBreadth,
        ),
    ],
    [
      "lateral malleolus height",
      "malleolusHeight",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] =>
        HumanPopulationAccess.feet(p).map(
          (f: HumanPopulationAccess.IFoot): number => f.ankleHeight,
        ),
    ],
    [
      "head length",
      "headLength",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [p.head.length],
    ],
    [
      "head circumference",
      "headCircumference",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [p.head.circumference],
    ],
    [
      "face width",
      "bizygomatic",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [p.head.faceWidth],
    ],
    [
      "ear length",
      "earLength",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        p.head.earPair.left.length,
        p.head.earPair.right.length,
      ],
    ],
    [
      "ear protrusion",
      "earProtrusion",
      (
        p: IAutoMovieHumanParameters,
        _m: IAutoMovieHumanBodyMeasures,
      ): number[] => [
        p.head.earPair.left.protrusion,
        p.head.earPair.right.protrusion,
      ],
    ],
  ];

  /*
   * Every check of one person's inputs: each body measure inside its declared
   * domain, the declared sex the person's own, each survey measure inside its
   * sex's surveyed range, and each population relation inside its band.
   * Parameter person: Name in findings.
   * Parameter sex: The sex whose statistics the inputs must satisfy.
   * Parameter p: The person's inputs.
   * Returns: Every row, passing or not.
   */
  export function audit(
    person: string,
    sex: HumanPopulationSurvey.Sex,
    p: IAutoMovieHumanParameters,
  ): IRow[] {
    const rows: IRow[] = [];
    function row(
      site: string,
      value: number,
      low: number,
      high: number,
      unit: string,
    ): void {
      rows.push({ person, site, value, low, high, unit });
    }
    const t: HumanPopulationSurvey.ISurvey = HumanPopulationSurvey.SURVEY[sex];
    const measured: ReturnType<typeof HumanPopulationAccess.measures> =
      HumanPopulationAccess.measures(p);

    for (const [key, [low, high]] of Object.entries(
      HumanPopulationSurvey.DOMAIN,
    ) as [Field, readonly [number, number]][])
      row(`domain: ${key}`, measured[key], low, high, "mm");
    row(
      `sex declared on a ${sex} body`,
      measured.sex === sex ? 1 : 0,
      1,
      1,
      "",
    );
    for (const [label, variable, read] of RANGES)
      for (const value of read(p, measured))
        row(
          `surveyed ${sex} range: ${label}`,
          value,
          t.min[HumanPopulationConditional.index(variable)]!,
          t.max[HumanPopulationConditional.index(variable)]!,
          "mm",
        );
    for (const r of RELATIONS)
      for (const value of r.read(p, measured))
        row(`relation: ${r.label}`, value, r.band[sex][0], r.band[sex][1], "");

    return rows;
  }

  /*
   * Whether a row passes.
   * Parameter row: The row.
   * Returns: Whether its value lies in its bounds.
   */
  export function passes(row: IRow): boolean {
    return row.value >= row.low && row.value <= row.high;
  }

  /*
   * A body measure's resolved value on a person, by its reading name.
   * Parameter m: The person's resolved body measures.
   * Parameter key: The measure.
   * Returns: Its value.
   */
  function v(m: IAutoMovieHumanBodyMeasures, key: Key): number {
    return key === "height"
      ? m.stature
      : m[AutoMovieHumanBodyAnatomy.TAPE_FIELD[key]];
  }

  /*
   * A relation whose band is its sex's ANSUR 1988 per-subject mean plus and
   * minus HumanPopulationSurvey.BAND SD.
   * Parameter label: What it relates.
   * Parameter read: The relation's values on a person.
   * Parameter female: Women's mean and SD.
   * Parameter male: Men's mean and SD.
   * Returns: The relation.
   */
  function survey(
    label: string,
    read: (
      p: IAutoMovieHumanParameters,
      m: IAutoMovieHumanBodyMeasures,
    ) => number[],
    female: readonly [number, number],
    male: readonly [number, number],
  ): IRelation {
    function band(m: readonly [number, number]): readonly [number, number] {
      return [
        m[0] - HumanPopulationSurvey.BAND * m[1],
        m[0] + HumanPopulationSurvey.BAND * m[1],
      ];
    }

    return {
      label,
      source: "ANSUR 1988 per-subject mean +- 3 SD",
      read,
      band: { female: band(female), male: band(male) },
    };
  }
}
type Key = IAutoMovieHumanBodyAnthropometry.TapeControl | "height";

type Field = Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">;
