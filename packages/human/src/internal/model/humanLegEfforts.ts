import type {
  AutoMovieHumanSex,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import { HUMAN_LEG_STRENGTH } from "../joint/read-human-joint-strength/HUMAN_LEG_STRENGTH";
import { humanBodyMeasure } from "./humanBodyMeasure";

/**
 * Anderson, Madigan and Nussbaum (2007), Table 3, mean active c1.
 * RBDL 7dfbd4b1e8ce addons/muscle/Millard2016TorqueMuscle.cc:46,176–213,
 * 513–530,1344–1351 and .h:120–142,706–708,757–772. The source uses
 * extension for plantar flexion. The clinical direction already includes
 * the frame sign, so positive here always follows the published unit axis.
 * See tests/testMillard2016TorqueMuscle.cc:183–204,235–251.
 *
 * For the plantar flexion of women over 65 the paper prints 0.130 and RBDL holds
 * 0.125. The paper is the measurement, so its number stands here.
 */
export function humanLegEfforts(
  table: IAutoMovieHumanJointTable,
  sex: AutoMovieHumanSex | undefined,
  stature: number | undefined,
  prior: IAutoMovieHumanSurveyPrior | undefined,
  massKg?: number,
): IAutoMovieHumanJointTable {
  if (!sex || !stature || !prior || !Number.isSafeInteger(prior.ageYears))
    return table;
  const age: number = prior.ageYears;
  const cohort: number = age >= 18 && age <= 25
    ? 0
    : age >= 55 && age <= 65
      ? 1
      : age > 65
        ? 2
        : -1;
  if (cohort < 0) return table;
  const mass = humanBodyMeasure({ type: "mass", prior, massKg, stature });
  if (!mass.success) return table;
  const scale: number = stature / 1000 * mass.value * 9.81;
  // Detects arithmetic overflow in leg-effort torque scale.
  if (scale <= 0 || scale === Infinity) return table;
  const index: number = cohort * 2 + (sex === "male" ? 0 : 1);
  const population: string = ["18–25", "55–65", "over 65"][cohort]!;
  function limit(
    joint: string,
    motion: string,
    coefficient: number,
  ): IAutoMovieHumanJointTable.ILimit {
    return {
      magnitude: scale * coefficient,
      unit: "N m",
      protocol: `Maximum active isometric ${joint} ${motion}, active ${sex} adults ${population}, population estimate`,
      source: `Anderson et al. 2007, Table 3, c1 = ${coefficient}`,
    };
  }
  return {
    joints: table.joints.map(
      (
        joint: IAutoMovieHumanJointTable.IJoint,
      ): IAutoMovieHumanJointTable.IJoint => {
        const row: typeof PEAKS[number] | undefined = PEAKS.find(
          (entry: typeof PEAKS[number]): boolean => joint.bone === "left" + entry.bone || joint.bone === "right" + entry.bone,
        );
        if (!row) return joint;
        const positive: IAutoMovieHumanJointTable.ILimit = limit(
          row.name,
          row.bone === "Foot" ? "dorsiflexion" : "flexion",
          row.flexion[index]!,
        );
        const negative: IAutoMovieHumanJointTable.ILimit = limit(
          row.name,
          row.bone === "Foot" ? "plantar flexion" : "extension",
          row.extension[index]!,
        );
        if (!(positive.magnitude > 0 && negative.magnitude > 0)) return joint;
        return {
          ...joint,
          axes: joint.axes.map(
            (
              axis: IAutoMovieHumanJointTable.IAxis,
            ): IAutoMovieHumanJointTable.IAxis =>
              axis.channel === "flexion"
                ? { ...axis, positive, negative }
                : axis,
          ),
        };
      },
    ),
  };
}

/** Shares of people of 18 to 25 years, which the table over angle and speed owns. */
function young(
  motion: keyof typeof HUMAN_LEG_STRENGTH,
): readonly [number, number] {
  const { male, female } = HUMAN_LEG_STRENGTH[motion];
  return [male.share, female.share];
}

// Male, female within each successive age group, in RBDL table order.
const PEAKS = [
  {
    bone: "UpperLeg",
    name: "hip",
    extension: [...young("hipExtension"), 0.171, 0.140, 0.144, 0.138],
    flexion: [...young("hipFlexion"), 0.107, 0.091, 0.101, 0.081],
  },
  {
    bone: "LowerLeg",
    name: "knee",
    extension: [...young("kneeExtension"), 0.156, 0.128, 0.137, 0.124],
    flexion: [...young("kneeFlexion"), 0.081, 0.060, 0.069, 0.060],
  },
  {
    bone: "Foot",
    name: "ankle",
    extension: [...young("anklePlantarflexion"), 0.114, 0.093, 0.106, 0.130],
    flexion: [...young("ankleDorsiflexion"), 0.028, 0.024, 0.029, 0.022],
  },
] as const;
