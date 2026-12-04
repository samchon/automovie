import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { WALK_STEPS_WIDTH } from "../../compose/locomotion/WALK_STEPS_WIDTH";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/** The measured means for one cohort walking at a comfortable pace. */
interface IProfileRow {
  step: number;
  cadence: number;
  width?: number;
  swing?: number;
  asymmetry?: number;
  citation: string;
}

const PEDIATRIC: string =
  "Rygelová et al. (2023), Tables 1–2, doi:10.1371/journal.pone.0285558";
const SCHOOL_AGE: string =
  "Lythgo et al. (2011), Tables 2 and 4, free speed, doi:10.1016/j.gaitpost.2010.09.017";
const OLDER_ADULT: string =
  "Gait Parameters in Healthy Older Adults in Korea, Table 2, PMCID:PMC11824536";
const PROSTHETIC: string =
  "Kinetic Gait Parameters in Unilateral Lower Limb Amputations and Normal Gait in Able-Bodied (2022), Table 2, doi:10.3390/jcm11102683";
const LATE_PREGNANCY: string =
  "Kinematic Analysis of Gait in the Second and Third Trimesters of Pregnancy (2013), Table 1, PMCID:PMC3572696";
const OBESITY: string =
  "Pataky et al. (2014), Table 1, normal walking, doi:10.1002/oby.20514";

const TODDLER: IProfileRow = {
  step: 0.34,
  cadence: 60 / 0.38,
  width: 0.09,
  swing: 0.26 / 0.75,
  citation: `${PEDIATRIC}, age 2 cohort`,
};

const CHILD: readonly IProfileRow[] = [
  {
    step: 0.38,
    cadence: 60 / 0.38,
    width: 0.08,
    swing: 0.27 / 0.76,
    citation: `${PEDIATRIC}, age 3 cohort`,
  },
  {
    step: (0.4843 + 0.4817) / 2,
    cadence: ((2.45 + 2.5) / 2) * 60,
    swing: (0.34 * 2.45 + 0.33 * 2.5) / 4,
    citation: "Reference Values of Spatial and Temporal Gait Parameters in a Contemporary Sample of Spanish Preschool Children (2022), Table 1, equal average of the age 4 boys' and girls' means, doi:10.3390/children9081150",
  },
  {
    step: 0.545,
    cadence: 140,
    width: 0.078,
    swing: 0.424,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.581,
    cadence: 136.6,
    width: 0.078,
    swing: 0.43,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.597,
    cadence: 133.1,
    width: 0.085,
    swing: 0.429,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.631,
    cadence: 130.8,
    width: 0.08,
    swing: 0.43,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.631,
    cadence: 125.8,
    width: 0.089,
    swing: 0.426,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.674,
    cadence: 123.4,
    width: 0.091,
    swing: 0.427,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.687,
    cadence: 119.9,
    width: 0.09,
    swing: 0.417,
    citation: SCHOOL_AGE,
  },
  {
    step: 0.726,
    cadence: 114.6,
    width: 0.087,
    swing: 0.418,
    citation: SCHOOL_AGE,
  },
];

const ELDERLY: readonly IProfileRow[] = [
  {
    step: 0.5515,
    cadence: 106.31,
    width: 0.0954,
    swing: 0.3579,
    citation: OLDER_ADULT,
  },
  {
    step: 0.5169,
    cadence: 104.47,
    width: 0.0976,
    swing: 0.3487,
    citation: OLDER_ADULT,
  },
  {
    step: 0.4568,
    cadence: 102.01,
    width: 0.1003,
    swing: 0.3444,
    citation: OLDER_ADULT,
  },
];

const BELOW_KNEE: IProfileRow = {
  step: (0.6649 + 0.6689) / 2,
  cadence: 103.7823,
  width: 0.1299,
  swing: 1 - ((0.7704 + 0.7301) * 103.7823) / 240,
  asymmetry: (0.7704 - 0.7301) / (0.7704 + 0.7301),
  citation: `${PROSTHETIC}, transtibial cohort`,
};

const ABOVE_KNEE: IProfileRow = {
  step: (0.6442 + 0.6573) / 2,
  cadence: 100.7493,
  width: 0.1651,
  swing: 1 - ((0.807 + 0.7157) * 100.7493) / 240,
  asymmetry: (0.807 - 0.7157) / (0.807 + 0.7157),
  citation: `${PROSTHETIC}, transfemoral cohort`,
};

const PREGNANCY: readonly IProfileRow[] = [
  {
    step: 1.41 / 2,
    cadence: 119.9,
    swing: 1 - 0.6,
    citation: "Does the first trimester of pregnancy induce alterations in the walking pattern? (2019), Table 2, doi:10.1371/journal.pone.0209766",
  },
  {
    step: 0.63,
    cadence: 120 / 1.081,
    width: 0.096,
    swing: (0.439 + 0.438) / (2 * 1.081),
    citation: `${LATE_PREGNANCY}, second trimester`,
  },
  {
    step: (0.616 + 0.618) / 2,
    cadence: 120 / 1.091,
    width: 0.101,
    swing: (0.435 + 0.436) / (2 * 1.091),
    citation: `${LATE_PREGNANCY}, third trimester`,
  },
];

const OBESE: readonly IProfileRow[] = [
  { step: 1.34 / 2, cadence: 120, citation: `${OBESITY}, BMI [30, 35)` },
  { step: 1.26 / 2, cadence: 109, citation: `${OBESITY}, BMI [35, 40)` },
  { step: 1.29 / 2, cadence: 109, citation: `${OBESITY}, BMI ≥40` },
];

/** Select a measured cohort and bind its comfortable gait to a canonical rig. */
export function prepareHumanVariationProfile(
  body: IAutoMovieMotionHumanBody,
  props: IAutoMovieMotionHumanVariationProfile,
): IAutoMovieMotionHumanVariationProfiled {
  const row: IProfileRow = profileRow(props);
  const m: IAutoMovieBodyMeasure = body.measure;
  // Separate population means can round or average to different speeds. Keep
  // the measured step and cadence coupled on the planner's one speed clock.
  const speed: number = (row.step * row.cadence) / 60;
  const froude: number =
    speed ** 2 / (AutoMovieEngineGravity.STANDARD * m.hipHeight);
  const walk: IAutoMovieMotionHumanWalkGait = walkWalking(froude);
  const stepScale: number = row.step / (m.hipHeight * walk.step(froude));
  const width: number = row.width ?? m.hipHeight * WALK_STEPS_WIDTH;
  const gait: IAutoMovieMotionHumanWalkGait = {
    ...walk,
    step: (fr: number): number => stepScale * walk.step(fr),
    swing: row.swing === undefined ? walk.swing : 2 * row.swing,
    width: width / m.hipHeight,
    ...(props.kind === "prosthetic" && row.asymmetry !== undefined
      ? { limp: { side: props.side ?? "right", share: row.asymmetry } }
      : {}),
  };
  const source: IAutoMovieMotionHumanVariation.IUse["source"] = {
    type: "cited",
    citation: row.citation,
  };
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [
    { key: "variation.profile.step", value: row.step, source },
    { key: "variation.profile.cadence", value: row.cadence, source },
  ];
  if (row.width !== undefined)
    uses.push({ key: "variation.profile.width", value: row.width, source });
  if (row.swing !== undefined)
    uses.push({ key: "variation.profile.swing", value: row.swing, source });
  if (row.asymmetry !== undefined)
    uses.push({ key: "variation.profile.asymmetry", value: row.asymmetry, source });
  const { crown, chin } = body.surfaces.regions;
  const head: IAutoMovieResolvedBone = preparePoseBones(body, ["head"])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieEngineBoneIndex.head]!;
  return {
    gait,
    stoop: gait.lean,
    width,
    speed,
    proportions: {
      head:
        AutoMovieEngineQuaternion.rotateVector(
          head.worldRotation,
          AutoMovieEngineVector3.subtract(crown.point, chin.point),
        ).y / m.stature,
      shoulders: (2 * m.shoulderHalfWidth) / m.stature,
      arm: (m.upperArm + m.forearm + m.hand) / m.stature,
      trunk: (m.shoulderHeight - m.hipHeight) / m.stature,
      leg: m.hipHeight / m.stature,
    },
    uses,
  };
}

/** Read the declared age, gestational week, or BMI class without fitting between cohorts. */
function profileRow(props: IAutoMovieMotionHumanVariationProfile): IProfileRow {
  const bound: typeof AutoMovieMotionHumanRefusal.Bound.within =
    AutoMovieMotionHumanRefusal.Bound.within;
  switch (props.kind) {
    case "toddler":
      bound("age", props.age ?? 2.5, 2, 3, "years", "maximum");
      return TODDLER;
    case "child": {
      const age: number = bound(
        "age",
        props.age ?? 8,
        3,
        13,
        "years",
        "maximum",
      );
      return CHILD[Math.floor(age) - 3]!;
    }
    case "elderly": {
      const age: number = bound(
        "age",
        props.age ?? 75,
        60,
        90,
        "years",
        "maximum",
      );
      return ELDERLY[Math.floor(age / 10) - 6]!;
    }
    case "prosthetic":
      return props.level === "aboveKnee" ? ABOVE_KNEE : BELOW_KNEE;
    case "pregnant": {
      const week: number = props.week ?? 36;
      if (week === 12) return PREGNANCY[0]!;
      if (week >= 25 && week <= 29.1) return PREGNANCY[1]!;
      if (week >= 34.6 && week <= 38.4) return PREGNANCY[2]!;
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "week",
        value: week,
        feasible: {
          kind: "alternatives",
          values: ["12", "25–29.1", "34.6–38.4"],
        },
        reason: "no measured pregnancy cohort covers the requested week",
        fix: "give week 12 or a week in one of the two measured ranges",
      });
    }
    case "obese": {
      const bmi: number = bound("bmi", props.bmi ?? 35, 30, Infinity, "kg/m²");
      return OBESE[bmi < 35 ? 0 : bmi < 40 ? 1 : 2]!;
    }
  }
}
