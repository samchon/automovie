import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanError,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPlacesAnkle } from "../foot/foot-places/humanFootPlacesAnkle";
import { humanParameterError } from "../parameter-resolution/humanParameterError";

/**
 * Read the standing joints in metres and the body's own tapes in millimetres.
 *
 * Winter, Biomechanics and Motor Control of Human Movement, 4th ed., ch. 4.
 * The circular radii are those of the rigid polygon representation. The heel
 * offset uses the MakeHuman foot placement law, MPFB2 d9648f3257.
 */
export function humanMotionMeasure(
  skeleton: IAutoMovieHumanSharedSkeleton,
  anatomy: IAutoMovieModelProducts.IAnthropometry,
  prior: IAutoMovieHumanSurveyPrior | undefined,
  extremities: IAutoMovieHumanExtremityDimensions | undefined,
  headCircumference: number,
  massKg?: number,
): IAutoMovieResult<IAutoMovieBodyMeasure, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const positions: Map<AutoMovieHumanJointName, IAutoMovieVector3> = new Map();
  const tips: Map<string, IAutoMovieVector3> = new Map();
  for (const line of skeleton.centerlines) {
    if (line.region === "finger") tips.set(line.id, line.stations[line.stations.length - 1]!.position);
    for (const station of line.stations)
      for (const joint of station.joints) positions.set(joint, station.position);
  }
  function at(joint: AutoMovieHumanJointName): IAutoMovieVector3 {
    return positions.get(joint)!;
  }
  function distance(a: AutoMovieHumanJointName, b: AutoMovieHumanJointName): number {
    const p: IAutoMovieVector3 = at(a);
    const q: IAutoMovieVector3 = at(b);
    return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  }
  function mean(read: (side: "left" | "right") => number): number {
    return (read("left") + read("right")) / 2;
  }
  function metres(key: Exclude<keyof IAutoMovieModelProducts.IAnthropometry, "sex">): number {
    const item: IAutoMovieModelProducts.IAnthropometry["stature"] = anatomy[key];
    if (item.type !== "missing") return item.value / 1000;
    errors.push(humanParameterError("constraint", "$.body.anatomy." + key, key, item.reason));
    return Number.NaN;
  }
  const stature: number = metres("stature");
  const hands: IAutoMovieHumanExtremityDimensions["hands"] = extremities?.hands;
  const feet: IAutoMovieHumanExtremityDimensions["feet"] = extremities?.feet;
  if (!feet || !hands)
    errors.push(humanParameterError("constraint", "$.parameters.extremities", "sided hands and feet", "Missing extremity measurements."));
  if (massKg !== undefined && prior && (prior.type !== "mass" || prior.massKg !== massKg))
    errors.push(humanParameterError("constraint", "$.massKg", "agreement with a mass prior only", "Conflicting mass inputs."));
  const mass: number | undefined = massKg ?? (prior?.type === "bmi" ? prior.bmi * stature * stature : prior?.massKg);
  if (mass === undefined || !Number.isFinite(mass) || mass <= 0)
    errors.push(humanParameterError("constraint", "$.massKg", "a positive mass in kg or a survey prior", "Missing or invalid mass."));
  const chestDepth: number = metres("chestDepth");
  const chestBreadth: number = metres("chestBreadth");
  const upperArmRadius: number = metres("axillaryArmCircumference") / (2 * Math.PI);
  const forearmRadius: number = metres("forearmCircumference") / (2 * Math.PI);
  const thighRadius: number = metres("thighCircumference") / (2 * Math.PI);
  const shankRadius: number = metres("calfCircumference") / (2 * Math.PI);
  if (errors.length || mass === undefined || !hands || !feet) return { success: false, value: null, errors };
  const footLength: number = mean((side: "left" | "right"): number => feet[side].footLength);
  const value: IAutoMovieBodyMeasure = {
    stature,
    mass,
    hipHeight: mean((side: "left" | "right"): number => at(`${side}UpperLeg`).y),
    hipHalfWidth: distance("leftUpperLeg", "rightUpperLeg") / 2,
    waistHeight: at("spine").y,
    chestHeight: at("chest").y,
    neckHeight: at("neck").y,
    headHeight: at("head").y,
    eyeHeight: mean((side: "left" | "right"): number => at(`${side}Eye`).y),
    headRadius: headCircumference / (2000 * Math.PI),
    shoulderHeight: mean((side: "left" | "right"): number => at(`${side}UpperArm`).y),
    shoulderHalfWidth: distance("leftUpperArm", "rightUpperArm") / 2,
    upperArm: mean((side: "left" | "right"): number => distance(`${side}UpperArm`, `${side}LowerArm`)),
    forearm: mean((side: "left" | "right"): number => distance(`${side}LowerArm`, `${side}Hand`)),
    hand: mean((side: "left" | "right"): number => {
      const wrist: IAutoMovieVector3 = at(`${side}Hand`);
      const tip: IAutoMovieVector3 = tips.get(`${side}MiddleProximal`)!;
      return Math.hypot(tip.x - wrist.x, tip.y - wrist.y, tip.z - wrist.z);
    }),
    thigh: mean((side: "left" | "right"): number => distance(`${side}UpperLeg`, `${side}LowerLeg`)),
    shank: mean((side: "left" | "right"): number => distance(`${side}LowerLeg`, `${side}Foot`)),
    ankleHeight: mean((side: "left" | "right"): number => at(`${side}Foot`).y),
    footLength: footLength / 1000,
    heel: humanFootPlacesAnkle(footLength) / 1000,
    footBreadth: mean((side: "left" | "right"): number => feet[side].footBreadth) / 1000,
    handBreadth: mean((side: "left" | "right"): number => hands[side].handBreadth) / 1000,
    chestDepth, chestBreadth, upperArmRadius, forearmRadius, thighRadius, shankRadius,
  };
  for (const [key, scalar] of Object.entries(value))
    if (!(scalar > 0 && Number.isFinite(scalar)))
      errors.push(humanParameterError("measurement", "$.measure." + key, "a positive finite measure", "Invalid standing dimensions.", scalar));
  return errors.length ? { success: false, value: null, errors } : { success: true, value };
}
