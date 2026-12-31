import type { AutoMovieBodySide } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { benchAcross } from "./benchAcross";
import { bodySeen } from "./bodySeen";
import { exerciseCase } from "./exerciseCase";
import { limbs } from "./limbs";
import { setCase } from "./setCase";

/** Holds and slow exercises of the trunk. */
export function trunkHoldCases(): readonly IStagedCase[] {
  return [forearmPlank(), hollowHold(), ...SIDES.map(deadBug), superman(), benchDip("", "benchDip", [70, 110], { least: limbs.metre(0.12) }), benchDip("-shallow", "shallowBenchDip", [30, 65], { least: limbs.metre(0.02), most: limbs.metre(0.12) })];
}

/** One line from head to heels rests on forearms and toes. */
function forearmPlank(): IStagedCase {
  return exerciseCase("trunk-hold-forearm-plank", { kind: "forearmPlank" }, {
    also: [
      ...SIDES.flatMap((side) => [bodySeen.bent(`${side}LowerArm`, HELD, 70, 110), bodySeen.bent(`${side}LowerLeg`, HELD, -2, 15), bodySeen.past(`${side}LowerLeg`, GROUND_TOP, AXES.up, HELD, { least: limbs.leg(0.065) })]),
      bodySeen.leans("neck", "hips", AXES.ahead, HELD, { least: 155 }), bodySeen.leans("hips", "leftFoot", AXES.ahead, HELD, { least: 155 }),
    ],
  });
}

/** On the back alone the straight arms, the shoulders and the straight legs come off the ground and stay so. */
function hollowHold(): IStagedCase {
  return exerciseCase("trunk-hold-hollow-hold", { kind: "hollowHold" }, {
    also: SIDES.flatMap((side) => [
      ...["Foot", "Hand"].map((part) => bodySeen.past(`${side}${part}`, GROUND_TOP, AXES.up, ["set/hollow", "set/held"], { least: limbs.leg(0.087) })), bodySeen.bent(`${side}LowerLeg`, "set/held", -2, 15), bodySeen.bent(`${side}LowerArm`, "set/held", -2, 15),
      bodySeen.moved(`${side}Foot`, "set/hollow", "set/held", { most: limbs.leg(0.043) }),
    ]),
  });
}

/** One arm and the leg of the other side go down until they are just off the ground, and then the other two. */
function deadBug(side: AutoMovieBodySide): IStagedCase {
  return exerciseCase(`trunk-hold-dead-bug-${side}`, { kind: "deadBug", side }, {
    also: setCase.TWICE.flatMap((n) => {
      const arm: AutoMovieBodySide = n === 1 ? side : otherOf(side);
      const leg: AutoMovieBodySide = otherOf(arm);
      return [
        bodySeen.past(`${arm}Hand`, GROUND_TOP, AXES.up, `set/bottom${n}`, { least: 0, most: limbs.arm(0.517) }), bodySeen.past(`${leg}Foot`, GROUND_TOP, AXES.up, `set/bottom${n}`, { least: 0, most: limbs.leg(0.268) }),
        bodySeen.bent(`${leg}LowerLeg`, `set/bottom${n}`, -2, 15), bodySeen.bent(`${arm}LowerLeg`, `set/bottom${n}`, 75, 105),
        bodySeen.leans(`${leg}UpperArm`, `${leg}Hand`, AXES.up, `set/bottom${n}`, { most: 20 }), bodySeen.leans(`${arm}UpperLeg`, `${arm}LowerLeg`, AXES.up, `set/bottom${n}`, { most: 20 }),
        ...SIDES.flatMap((limb) => [bodySeen.leans(`${limb}UpperArm`, `${limb}Hand`, AXES.up, `set/top${n}`, { most: 20 }), bodySeen.leans(`${limb}UpperLeg`, `${limb}LowerLeg`, AXES.up, `set/top${n}`, { most: 20 })]),
      ];
    }),
  });
}

/** On the front the straight arms and legs rise together while the trunk stays down. */
function superman(): IStagedCase {
  return exerciseCase("trunk-hold-superman", { kind: "superman" }, {
    also: setCase.TWICE.flatMap((n) => SIDES.flatMap((side) => [
      ...["Hand", "Foot"].map((part) => bodySeen.moved(`${side}${part}`, `set/bottom${n}`, `set/top${n}`, { least: limbs.leg(0.054) }, AXES.up)), bodySeen.bent(`${side}LowerLeg`, `set/top${n}`, -2, 15), bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 15),
    ])),
  });
}

/** The elbows lower the hips in front of a bench behind the body. */
function benchDip(variant: string, kind: "benchDip" | "shallowBenchDip", elbow: readonly [number, number], sinks: Parameters<typeof bodySeen.moved>[3]): IStagedCase {
  const { beside, on } = benchAcross(-0.4);
  return exerciseCase(`trunk-hold-bench-dip${variant}`, { kind, on }, {
    beside,
    also: setCase.TWICE.flatMap((n) => [
      ...SIDES.flatMap((side) => [bodySeen.bent(`${side}LowerArm`, `set/bottom${n}`, ...elbow), bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25)]),
      bodySeen.past("seat", onPart("bench", "top"), AXES.ahead, `set/bottom${n}`, { least: limbs.metre(0.15) }), bodySeen.moved("hips", `set/bottom${n}`, `set/top${n}`, sinks, AXES.up),
    ]),
  });
}

const HELD = ["set/raised", "set/held"] as const;
