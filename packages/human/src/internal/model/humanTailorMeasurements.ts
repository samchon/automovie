import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { humanSeatHeightOf } from "../body-anatomy/body-anatomy/humanSeatHeightOf";
import { HUMAN_TRUNK_LANDMARKS_OMPHALION } from "../trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_OMPHALION";
import { humanTrunkLandmarksAt } from "../trunk/trunk-landmarks/humanTrunkLandmarksAt";
import { humanFinding } from "./humanFinding";

export function humanTailorMeasurements(
  anatomy: IAutoMovieModelProducts.IAnthropometry,
  left: number,
  right: number,
  resolved?: IAutoMovieHumanBodyMeasures,
  designed: boolean = false,
): IAutoMovieResult<IAutoMovieModelProducts.ITailorMeasurements, Finding, null> {
  // FreeSewing's measurements: the inseam stops at the ankle. ANSUR II measures the crotch
  // from the navel, while the block's front and back cross seams start at the waist.
  const fields = [
    "inseam",
    "cervicaleHeight",
    "waistHeight",
    "waistCircumference",
    "hipCircumference",
    "crotchLength",
    "posteriorCrotchLength",
    "glutealFurrowHeight",
    "thighCircumference",
    "kneeCircumference",
    "midpatellaHeight",
    "heelAnkleCircumference",
  ] as const;
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const doubt = (
    segments: string[],
    expected: string,
    reason: string,
    value: number,
  ): void => {
    warnings.push({
      ...humanFinding("human.tailorMeasurements", "range", segments, expected, reason, value),
      severity: "warning",
    });
  };
  const tape = new Map<typeof fields[number], number>();
  for (const name of fields) {
    const item = anatomy[name];
    if (designed && resolved) tape.set(name, resolved[name]);
    else if (item.type === "missing") {
      if (resolved !== undefined) tape.set(name, resolved[name]);
      else errors.push(humanFinding("human.tailorMeasurements", "unsupported",
        ["parameters", "body", "anatomy", name], "a measured or estimated " + name, item.reason));
    } else tape.set(name, item.value);
  }
  for (const [side, height] of [
    ["left", left],
    ["right", right],
  ] as const) {
    if (height > 0) continue;
    doubt(
      ["parameters", "extremities", "feet", side, "ankleHeight"],
      "a positive ankle height",
      "The inseam cannot be located above the floor.",
      height,
    );
  }
  // The seat is the person's own, else that of the resolved body, else the likeliest one above this crotch.
  const { buttockHeight, sex, stature } = anatomy;
  const seat: number | undefined =
    buttockHeight.type === "missing" || (designed && resolved)
      ? resolved?.buttockHeight
      : buttockHeight.value;
  let seatAbove = (_: number): number => seat!;
  if (seat === undefined) {
    if (sex.type !== "missing" && stature.type !== "missing")
      seatAbove =
        (crotchHeight) => humanSeatHeightOf(sex.value, { stature: stature.value, crotchHeight });
    else for (const [name, item] of Object.entries({ sex, stature }))
      if (item.type === "missing")
        errors.push(humanFinding("human.tailorMeasurements", "unsupported",
          ["parameters", "body", "anatomy", name], "a measured or estimated " + name, item.reason));
  }
  if (errors.length)
    return { success: false, value: null, errors, ...(warnings.length ? { warnings } : {}) };
  const crotch = tape.get("inseam")! + (left + right) / 2;
  const height = (share: number): number => humanTrunkLandmarksAt(
    crotch,
    tape.get("cervicaleHeight")!,
    share,
  );
  const waist = tape.get("waistHeight")!;
  const above = waist - height(HUMAN_TRUNK_LANDMARKS_OMPHALION);
  const back = tape.get("posteriorCrotchLength")!;
  const value: IAutoMovieModelProducts.ITailorMeasurements = {
    waist: tape.get("waistCircumference")! / 1000,
    waistHeight: waist / 1000,
    hip: tape.get("hipCircumference")! / 1000,
    waistToSeat: (waist - seatAbove(crotch)) / 1000,
    crotchFront: (tape.get("crotchLength")! - back + above) / 1000,
    crotchBack: (back + above) / 1000,
    glutealFurrow: tape.get("glutealFurrowHeight")! / 1000,
    inseam: tape.get("inseam")! / 1000,
    thigh: tape.get("thighCircumference")! / 1000,
    knee: tape.get("kneeCircumference")! / 1000,
    kneeHeight: tape.get("midpatellaHeight")! / 1000,
    heel: tape.get("heelAnkleCircumference")! / 1000,
  };
  for (const [name, length] of Object.entries(value)) {
    if (length > 0) continue;
    doubt(
      ["parameters", "body", "anatomy"],
      "a positive " + name,
      "The landmarks are inconsistent.",
      length,
    );
  }
  return { success: true, value, ...(warnings.length ? { warnings } : {}) };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
