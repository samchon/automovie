import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieModelProducts as Products,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieHumanTrunkLandmarks as Landmarks } from "../../generation/trunk/abdomen/AutoMovieHumanTrunkLandmarks";
import { humanFinding } from "./humanFinding";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

export function humanTailorMeasurements(
  anatomy: Products.IAnthropometry,
  left: number,
  right: number,
  resolved?: IAutoMovieHumanBodyMeasures,
): IAutoMovieResult<Products.ITailorMeasurements, Finding, null> {
  // FreeSewing 8a8de5a271 markdown/org/docs/measurements. The inseam
  // stops at the ankle. ANSUR II measures the crotch from the navel,
  // while the block's front and back cross seams start at the waist.
  const fields = ["inseam", "cervicaleHeight", "waistHeight", "waistCircumference",
    "hipCircumference", "crotchLength", "posteriorCrotchLength", "glutealFurrowHeight",
    "thighCircumference", "kneeCircumference", "midpatellaHeight", "heelAnkleCircumference"] as const;
  const errors: Finding[] = [];
  const tape = new Map<typeof fields[number], number>();
  for (const name of fields) {
    const item = anatomy[name];
    if (item.type === "missing") {
      if (resolved !== undefined) tape.set(name, resolved[name]);
      else errors.push(humanFinding("human.tailorMeasurements", "unsupported",
        ["parameters", "body", "anatomy", name], "a measured or estimated " + name, item.reason));
    } else tape.set(name, item.value);
  }
  for (const [side, height] of [["left", left], ["right", right]] as const) {
    if (height > 0) continue;
    errors.push(humanFinding("human.tailorMeasurements", "range",
      ["parameters", "extremities", "feet", side, "ankleHeight"], "a positive ankle height",
      "The inseam cannot be located above the floor."));
  }
  if (errors.length) return { success: false, value: null, errors };
  const crotch = tape.get("inseam")! + (left + right) / 2;
  const height = (share: number): number => Landmarks.at(crotch, tape.get("cervicaleHeight")!, share);
  const waist = tape.get("waistHeight")!;
  const above = waist - height(Landmarks.OMPHALION);
  const back = tape.get("posteriorCrotchLength")!;
  const value: Products.ITailorMeasurements = {
    waist: tape.get("waistCircumference")! / 1000,
    waistHeight: waist / 1000,
    hip: tape.get("hipCircumference")! / 1000,
    waistToSeat: (waist - height(Landmarks.BUTTOCK)) / 1000,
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
    errors.push(humanFinding("human.tailorMeasurements",
      "range", ["parameters", "body", "anatomy"], "a positive " + name, "The landmarks are inconsistent."));
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value };
}
