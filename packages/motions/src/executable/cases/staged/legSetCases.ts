import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { exerciseCase } from "./exerciseCase";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import type { setCase } from "./setCase";

/** Exercises without a weight in which the legs step, jump or lower the body, and quiet stands. */
export function legSetCases(): readonly IStagedCase[] {
  return [
    squat("quarter", "quarterSquat", [0.033, 0.215]), squat("half", "halfSquat", [0.087, 0.376]), squat("parallel", "squat", [0.269, 0.645]),
    ...SIDES.map((side) => lunge(`exercise-lunge-${side}`, { kind: "lunge", side })), lunge("exercise-lunge-alternate", { kind: "lunge", side: "right", alternates: true }), lunge("exercise-lunge-twist", { kind: "twistedLunge", side: "right", alternates: true }),
    exerciseCase("exercise-split-squat", { kind: "splitSquat", side: "left" }, { also: THRICE.flatMap((n) => lunged("left", `set/bottom${n}`)) }),
    ...SIDES.flatMap((side) => [
      marching(`exercise-high-knees-${side}`, "highKnees", side, (raised, when) => [bodySeen.past(`${raised}LowerLeg`, `${raised}UpperLeg`, AXES.up, when, { least: limbs.leg(-0.107), most: limbs.leg(0.107) })]),
      marching(`exercise-butt-kicks-${side}`, "buttKicks", side, (raised, when) => [bodySeen.bent(`${raised}LowerLeg`, when, 100, 140), bodySeen.past(`${raised}Knee`, `${raised}Heel`, AXES.ahead, when, { least: limbs.leg(0.162) })]),
    ]),
    jumpingJack(), wallSit(), tall("exercise-mountain-pose", "mountainPose"), tall("exercise-mountain-pose-quiet", "quietStand"),
  ];
}

/** The hips go down and come up by a height between two bounds, and the arms go ahead against them. */
function squat(depth: string, kind: "quarterSquat" | "halfSquat" | "squat", [least, most]: readonly [number, number]): IStagedCase {
  return exerciseCase(`exercise-squat-${depth}`, { kind }, {
    also: THRICE.flatMap((n) => [
      bodySeen.moved("hips", `set/held${n}`, `set/top${n}`, { least: limbs.leg(least), most: limbs.leg(most) }, AXES.up),
      ...(kind === "squat" ? SIDES.flatMap((side) => levelled(side, `set/bottom${n}`)) : []), ...SIDES.map((side) => bodySeen.past(`${side}Palm`, `${side}UpperArm`, AXES.ahead, `set/bottom${n}`, { least: limbs.arm(0.604) })),
    ]),
  });
}

function lunge(name: string, exercise: { readonly kind: "lunge" | "twistedLunge"; readonly side: AutoMovieBodySide; readonly alternates?: boolean }): IStagedCase {
  return exerciseCase(name, exercise, {
    also: THRICE.flatMap((n) => {
      const side: AutoMovieBodySide = exercise.alternates === true && n % 2 === 0 ? otherOf(exercise.side) : exercise.side;
      return [
        ...lunged(side, `set/bottom${n}`), bodySeen.moved("hips", `set/held${n}`, `set/top${n}`, { least: limbs.leg(0.216) }, AXES.up),
        ...(exercise.kind === "twistedLunge" ? [bodySeen.turned("chest", "hips", `set/bottom${n}`, side === "left" ? { least: 25, most: 50 } : { least: -50, most: -25 })] : []),
      ];
    }),
  });
}

/** The legs come up in turn, `side` first, and the arm of the other side goes ahead with each. */
function marching(name: string, kind: "highKnees" | "buttKicks", side: AutoMovieBodySide, shows: (raised: AutoMovieBodySide, when: string) => setCase.ISeen): IStagedCase {
  return exerciseCase(name, { kind, side }, {
    also: THRICE.flatMap((n) => {
      const raised: AutoMovieBodySide = n % 2 === 1 ? side : otherOf(side);
      return [...shows(raised, `set/top${n}`), bodySeen.past(`${raised}Foot`, GROUND_TOP, AXES.up, `set/top${n}`, { least: limbs.leg(0.162) }), bodySeen.past(`${otherOf(raised)}Palm`, `${raised}Palm`, AXES.ahead, `set/top${n}`, { least: limbs.arm(0.345) })];
    }),
  });
}

/** Three jumps with the feet apart and the arms over the head, and three back. */
function jumpingJack(): IStagedCase {
  return exerciseCase("exercise-jumping-jack", { kind: "jumpingJack" }, {
    also: THRICE.flatMap((n) => [
      bodySeen.apart("leftSole", "rightSole", `set/open${n}`, { least: limbs.leg(0.431) }), bodySeen.apart("leftSole", "rightSole", `set/top${n}`, { most: limbs.leg(0.376) }),
      ...SIDES.flatMap((side) => [
        bodySeen.past(`${side}Palm`, "crown", AXES.up, `set/open${n}`, { least: 0 }), bodySeen.past(`${side}UpperArm`, `${side}Palm`, AXES.up, `set/top${n}`, { least: limbs.arm(0.345) }), ...["flyOut", "flyIn"].map((fly) => bodySeen.past(`${side}ToePads`, GROUND_TOP, AXES.up, `set/${fly}${n}`, { least: limbs.leg(0.006) })),
      ]),
    ]),
  });
}

/** The back comes to a wall as the thighs come level, and stays on it. */
function wallSit(): IStagedCase {
  return exerciseCase("exercise-wall-sit", { kind: "wallSit", on: { site: onPart("wall", "face") } }, {
    beside: () => [placeModel({ declaration: partModel("wall", AutoMovieArchetypeWall.part({ kind: "full", height: 2.4, length: 1.6, thickness: 0.12, mass: 200 })), at: { x: 0, y: 0, z: -0.62 }, fixed: true })],
    also: [
      bodySeen.moved("hips", "set/still", "set/seated", { most: limbs.leg(-0.269) }, AXES.up), bodySeen.moved("hips", "set/release", "set/stood", { least: limbs.leg(0.269) }, AXES.up),
      ...SIDES.flatMap((side) => [...levelled(side, ["set/seated", "set/release"]), bodySeen.bent(`${side}LowerLeg`, "set/seated", 78, 102)]), bodySeen.past("upperBack", onPart("wall", "face"), AXES.ahead, ["set/seated", "set/release"], { least: -0.03, most: 0.04 }),
    ],
  });
}

/** A tall stand for ten seconds, with the palms ahead beside the thighs or as the arms hang. */
function tall(name: string, kind: "mountainPose" | "quietStand"): IStagedCase {
  return exerciseCase(name, { kind }, {
    also: [
      bodySeen.moved("crown", "set/settled", ["set/settled", "set/held"], { most: limbs.leg(0.032) }), bodySeen.leans("hips", "crown", AXES.up, ["set/settled", "set/held"], { most: 8 }), ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, "set/settled", -5, 10)),
      ...(kind === "mountainPose" ? SIDES.map((side) => bodySeen.past(`${side}UpperLeg`, `${side}Palm`, AXES.up, "set/settled", { least: limbs.arm(0.035) })) : []),
    ],
  });
}

function levelled(side: AutoMovieBodySide, when: bodySeen.IWhen): setCase.ISeen {
  return [bodySeen.past(`${side}UpperLeg`, `${side}LowerLeg`, AXES.up, when, { least: limbs.leg(-0.129), most: limbs.leg(0.107) })];
}

/** The front thigh is level, both knees are bent, and the feet are far apart. */
function lunged(lead: AutoMovieBodySide, when: string): setCase.ISeen {
  return [...levelled(lead, when), bodySeen.bent(`${lead}LowerLeg`, when, 70, 108), bodySeen.bent(`${otherOf(lead)}LowerLeg`, when, 70, 115), bodySeen.past(`${lead}Sole`, `${otherOf(lead)}Sole`, AXES.ahead, when, { least: limbs.leg(0.431) })];
}

const THRICE: readonly number[] = [1, 2, 3];
