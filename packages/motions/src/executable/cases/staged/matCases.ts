import type { AutoMovieBodySide } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { AutoMovieMotionExercise } from "../../../templates/activity/exercise/AutoMovieMotionExercise";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { benchAcross } from "./benchAcross";
import { bodySeen } from "./bodySeen";
import { exerciseCase } from "./exerciseCase";
import { limbs } from "./limbs";
import { setCase } from "./setCase";

/** Exercises on a mat. The person goes down from standing, does each of them twice and stays down. */
export function matCases(): readonly IStagedCase[] {
  const [incline, decline] = [benchAcross(0.75), benchAcross(-0.82)];
  return [
    pushUp("standard", { kind: "pushUp" }), pushUp("wide", { kind: "widePushUp" }), pushUp("pike", { kind: "pikePushUp" }), pushUp("incline", { kind: "inclinePushUp", on: incline.on }, incline.beside), pushUp("decline", { kind: "declinePushUp", on: decline.on }, decline.beside),
    ...SIDES.map(sidePlank), sunSalutation(), plank(), mountainClimber(),
    onMat("crunch", (n) => [bodySeen.moved("neck", "set/supine", `set/curl${n}`, { least: limbs.leg(0.054) }, AXES.up), bodySeen.moved(onPart("a"), `set/curl${n}`, `set/lower${n}`, { most: limbs.leg(0.032) })]),
    onMat("sitUp", (n) => [bodySeen.moved("neck", "set/supine", `set/up${n}`, { least: limbs.leg(0.269) }, AXES.up), bodySeen.leans(onPart("a"), "neck", AXES.up, `set/up${n}`, { most: 35 })]),
    bicycleCrunch(),
    onMat("lyingLegRaise", (n) => SIDES.flatMap((side) => [
      bodySeen.moved(`${side}Foot`, `set/lower${n}`, `set/raise${n}`, { least: limbs.leg(0.538) }), bodySeen.leans(`${side}UpperLeg`, `${side}Foot`, AXES.up, `set/raise${n}`, { most: 12 }), bodySeen.bent(`${side}LowerLeg`, `set/raise${n}`, -2, 15),
    ])),
    onMat("gluteBridge", (n) => [bodySeen.moved(onPart("a"), "set/supine", `set/bridge${n}`, { least: limbs.leg(0.108) }, AXES.up), ...SIDES.map((side) => bodySeen.leans("neck", `${side}LowerLeg`, AXES.ahead, `set/bridge${n}`, { most: 40 }))]),
    onMat("russianTwist", (n) => [
      ...SIDES.map((side) => bodySeen.past(`${otherOf(side)}UpperArm`, `${side}UpperArm`, AXES.ahead, `set/${side}${n}`, { least: limbs.leg(0.108) })), bodySeen.moved(onPart("a"), `set/left${n}`, `set/right${n}`, { most: limbs.leg(0.032) }),
    ]),
    onMat("birdDog", (n) => SIDES.flatMap((hand) => {
      const [out, back, foot]: readonly [string, string, AutoMovieBodySide] = [`set/${hand}Out${n}`, `set/${hand}Back${n}`, otherOf(hand)];
      return [
        bodySeen.moved(`${hand}Palm`, out, back, { least: limbs.arm(0.432) }), bodySeen.moved(`${foot}Foot`, out, back, { least: limbs.leg(0.216) }), bodySeen.past(`${hand}Palm`, "head", AXES.ahead, out, { least: limbs.arm(0.173) }), bodySeen.bent(`${foot}LowerLeg`, out, -2, 20),
      ];
    })),
  ];
}

/** What is seen of each repetition of an exercise that needs nothing but the mat. */
function onMat(kind: Exclude<AutoMovieMotionExercise.Kind, AutoMovieMotionExercise.AlternatingKind | AutoMovieMotionExercise.WalkingKind | AutoMovieMotionExercise.HeldKind>, shows: (n: number) => setCase.ISeen): IStagedCase {
  return exerciseCase(`mat-${kind}`, { kind }, { also: setCase.TWICE.flatMap(shows) });
}

/** The elbows bend until they are square, and press the body up again. */
function pushUp(variant: string, exercise: exerciseCase.IExercise, beside?: exerciseCase.IMore["beside"]): IStagedCase {
  return exerciseCase(`mat-push-up-${variant}`, exercise, {
    ...(beside === undefined ? {} : { beside }),
    also: [
      ...setCase.TWICE.flatMap((n) => SIDES.flatMap((side) => [bodySeen.bent(`${side}LowerArm`, `set/bottom${n}`, 70, 115), bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25)])),
      bodySeen.apart("leftPalm", "rightPalm", "set/bottom1", exercise.kind === "widePushUp" ? { least: limbs.metre(0.6) } : { most: limbs.metre(0.55) }),
    ],
  });
}

/** The body turns over the hand of a side, and the other hand points up. */
function sidePlank(side: AutoMovieBodySide): IStagedCase {
  const other: AutoMovieBodySide = otherOf(side);
  return exerciseCase(`mat-side-plank-${side}`, { kind: "sidePlank", side }, {
    also: [
      bodySeen.past(`${other}UpperArm`, `${side}UpperArm`, AXES.up, SIDED, { least: limbs.leg(0.323) }), bodySeen.past(`${other}Palm`, `${other}UpperArm`, AXES.up, SIDED, { least: limbs.arm(0.69) }),
      ...SIDES.map((leg) => bodySeen.bent(`${leg}LowerLeg`, SIDED, -2, 20)), bodySeen.leans("neck", "hips", AXES.up, SIDED, { least: 90, most: 125 }),
    ],
  });
}

function sunSalutation(): IStagedCase {
  return exerciseCase("mat-sun-salutation", { kind: "sunSalutation" }, {
    also: [
      ...SIDES.flatMap((side) => ["set/raised", "set/reached"].map((when) => bodySeen.past(`${side}Palm`, "head", AXES.up, when, { least: limbs.arm(0.173) }))),
      bodySeen.past("neck", "hips", AXES.up, "set/upward", { least: limbs.leg(0.216) }), bodySeen.past("hips", "neck", AXES.up, "set/downward", { least: limbs.leg(0.216) }), bodySeen.past("hips", "neck", AXES.up, "set/folded", { least: limbs.leg(0.108) }),
    ],
  });
}

/** One line from the head to the heels, which stays for two seconds. */
function plank(): IStagedCase {
  return exerciseCase("mat-plank", { kind: "plank" }, {
    also: [
      ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, ["set/plank", "set/held"], -2, 15)),
      bodySeen.leans("neck", "hips", AXES.ahead, ["set/plank", "set/held"], { least: 145 }), bodySeen.leans("hips", "leftFoot", AXES.ahead, ["set/plank", "set/held"], { least: 145 }),
    ],
  });
}

/** In the front support one knee after the other is drawn toward the chest. */
function mountainClimber(): IStagedCase {
  return onMat("mountainClimber", (n) => SIDES.map((side) => bodySeen.moved(`${side}LowerLeg`, `set/${side}${n}`, `set/${side}Back${n}`, { least: limbs.leg(0.216) })));
}

/** The shoulders to the knee of the other side while the other leg goes out, with both feet in the air. */
function bicycleCrunch(): IStagedCase {
  return onMat("bicycleCrunch", (n) => SIDES.flatMap((side) => {
    const [other, when]: readonly [AutoMovieBodySide, string] = [otherOf(side), `set/${side}${n}`];
    return [
      bodySeen.past(`${other}UpperArm`, `${side}UpperArm`, AXES.up, when, { least: limbs.leg(0.108) }), bodySeen.past(`${other}LowerLeg`, `${side}LowerLeg`, AXES.ahead, when, { least: limbs.leg(0.108) }), ...SIDES.map((leg) => bodySeen.past(`${leg}Foot`, GROUND_TOP, AXES.up, when, { least: limbs.leg(0.13) })),
    ];
  }));
}

const SIDED = ["set/sided", "set/held"] as const;
