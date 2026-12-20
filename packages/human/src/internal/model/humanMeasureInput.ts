import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerQueryContext,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanInput,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanSurveyDimension } from "../parameter-resolution/inferHumanBody";

type Joint = AutoMovieHumanJointName;
type Name = keyof IAutoMovieBodyMeasure;

export const STATIONS = {
  hipHeight: ["leftUpperLeg", "rightUpperLeg"],
  hipHalfWidth: ["leftUpperLeg", "rightUpperLeg"],
  waistHeight: ["spine"],
  chestHeight: ["chest"],
  neckHeight: ["neck"],
  headHeight: ["head"],
  eyeHeight: ["leftEye", "rightEye"],
  shoulderHeight: ["leftUpperArm", "rightUpperArm"],
  shoulderHalfWidth: ["leftUpperArm", "rightUpperArm"],
  upperArm: ["leftUpperArm", "leftLowerArm", "rightUpperArm", "rightLowerArm"],
  forearm: ["leftLowerArm", "leftHand", "rightLowerArm", "rightHand"],
  hand: ["leftHand", "leftMiddleDistal", "rightHand", "rightMiddleDistal"],
  thigh: ["leftUpperLeg", "leftLowerLeg", "rightUpperLeg", "rightLowerLeg"],
  shank: ["leftLowerLeg", "leftFoot", "rightLowerLeg", "rightFoot"],
  ankleHeight: ["leftFoot", "rightFoot"],
} as const satisfies Partial<Record<Name, readonly Joint[]>>;

export const TAPES = {
  stature: "stature",
  chestDepth: "chestDepth",
  chestBreadth: "chestBreadth",
  upperArmRadius: "axillaryArmCircumference",
  forearmRadius: "forearmCircumference",
  thighRadius: "thighCircumference",
  shankRadius: "calfCircumference",
} as const satisfies Partial<Record<Name, HumanSurveyDimension | "stature" | "forearmCircumference">>;

interface IStation {
  readonly joint: Joint;
  readonly frame: IAutoMovieHumanInput.IObservation["frame"];
  readonly source: string;
  readonly point: IAutoMovieVector3 | undefined;
}

interface IJointInput {
  readonly type: "joint";
  readonly name: keyof typeof STATIONS;
  readonly stations: readonly IStation[];
}

interface ITapeInput {
  readonly type: "tape";
  readonly name: keyof typeof TAPES;
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior?: IAutoMovieHumanSurveyPrior;
  readonly massKg?: number;
}

interface IMassInput {
  readonly type: "mass";
  readonly massKg: number | undefined;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
  readonly stature: number | undefined;
}

interface IHeadInput {
  readonly type: "headRadius";
  readonly circumference: number;
}

interface IPairInput {
  readonly type: "pair";
  readonly name: "handBreadth" | "footBreadth" | "footLength" | "heel";
  readonly left: number | undefined;
  readonly right: number | undefined;
}

export type IMeasureInput = IJointInput | ITapeInput | IMassInput | IHeadInput | IPairInput;

export function humanMeasureInput(
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>,
  name: Name,
): IMeasureInput {
  if (Object.hasOwn(STATIONS, name)) {
    const selected: keyof typeof STATIONS = name as keyof typeof STATIONS;
    const joints: readonly Joint[] = STATIONS[selected];
    const stations: IStation[] = [];
    const observations = member.child("observations");
    for (let i: number = 0; observations; ++i) {
      const row = observations.child(i);
      if (!row) break;
      const joint: Joint = row.child("joint")!.value;
      if (!joints.includes(joint) || row.child("posture")!.value !== "T") continue;
      const tip: boolean = selected === "hand" && joint.endsWith("Distal");
      stations.push({
        joint, frame: row.child("frame")!.value, source: row.child("source")!.value,
        point: row.child(tip ? "toward" : "center")?.value,
      });
    }
    return { type: "joint", name: selected, stations };
  }
  if (name === "mass") {
    const prior = member.field("prior")?.value;
    const massKg = member.field("massKg")?.value;
    return {
      type: "mass", prior, massKg,
      stature: prior?.type === "bmi" && massKg === undefined
        ? member.child("parameters")!.child("body")!.child("anatomy")!.child("stature")?.value
        : undefined,
    };
  }
  const parameters = member.child("parameters")!;
  if (name === "headRadius")
    return { type: "headRadius", circumference: parameters.child("head")!.child("circumference")!.value };
  if (name === "handBreadth") {
    const hands = parameters.child("extremities")?.child("hands");
    return {
      type: "pair", name, left: hands?.child("left")?.child(name)?.value,
      right: hands?.child("right")?.child(name)?.value,
    };
  }
  if (name === "footBreadth" || name === "footLength" || name === "heel") {
    const feet = parameters.child("extremities")?.child("feet");
    const key = name === "heel" ? "footLength" : name;
    return {
      type: "pair", name, left: feet?.child("left")?.child(key)?.value,
      right: feet?.child("right")?.child(key)?.value,
    };
  }
  const selected = name as keyof typeof TAPES;
  const key = TAPES[selected];
  const body = parameters.child("body")!.child("anatomy")!;
  const value = body.child(key)?.value;
  if (value !== undefined || key === "stature" || key === "forearmCircumference")
    return { type: "tape", name: selected, anatomy: { [key]: value } };
  const prior = member.field("prior")?.value;
  if (!prior) return { type: "tape", name: selected, anatomy: {} };
  return {
    type: "tape", name: selected, prior, massKg: member.field("massKg")?.value,
    anatomy: { sex: body.child("sex")?.value, stature: body.child("stature")?.value },
  };
}
