import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FEET } from "../../../internal/whole-body/FEET";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { ON_FACE } from "./ON_FACE";
import { propAct } from "./propAct";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/** Holds and slow exercises of the trunk. All degrees and shares of the limbs are chosen. */
export function trunkHoldCases(): readonly IStagedCase[] {
  return [forearmPlank(), hollowHold(), ...SIDES.map(deadBug), superman(), benchDip("", { y: -0.66, z: -0.09 }, -0.118, [70, 110]), benchDip("-shallow", { y: -0.49, z: -0.09 }, -0.14, [30, 65])];
}

/** From the front the elbows come under the shoulders, and one line from head to heels rests on forearms and toes for two and a half seconds. */
function forearmPlank(): IStagedCase {
  const down: floorWay.IWay = floorWay.prone();
  const held: IPose = { hips: limbs.legs({ y: -0.758, z: 0.059 }), chest: limbs.legs({ z: 0.387 }), arms: HANGING, hands: FLAT, feet: [floorWay.chestUp(limbs.leg(0.29))] };
  const onElbow = (side: AutoMovieBodySide): IContact => ({
    ...floorWay.lain(`${side}Elbow`, { from: "props", to: "lies", sets: "prone" }), a: shifted(onPart("ground", "top"), { x: 0.2 * outOf(side), z: 0.56 }), hold: { x: ZERO, y: ZERO, z: ZERO, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
  });
  return setCase("trunk-hold-forearm-plank", {
    positions: [
      ...down.positions, { hips: limbs.legs({ y: -0.871, z: 0.022 }), chest: limbs.legs({ z: 0.355 }), arms: HANGING, hands: FLAT, feet: [floorWay.chestUp(limbs.leg(0.269))], name: "props", arrives: 1 },
      { ...held, name: "plank2", arrives: 0.8 }, { ...held, name: "held", arrives: 2.5 }, { ...floorWay.flat(), name: "lies", arrives: 1 },
    ],
    contacts: [
      ...down.contacts, ...["abdomen", "sternum"].map((part) => down.on(part, "props")), ...SIDES.map((side) => down.on(`${side}ToePads`, null)), ...SIDES.map(onElbow),
      // The whole forearm lies there.
      ...SIDES.map((side): IContact => ({ ...floorWay.lain(`${side}Forearm`, { from: "props", to: "lies", sets: "prone" }), hold: { ...propAct.ANYHOW, ...ON_FACE } })),
      ...SIDES.map((side) => floorWay.palm(side, limbs.legs({ x: 0.194, z: 0.914 }), { from: "props", to: "lies", sets: "prone" })), ...["abdomen", "sternum"].map((part) => floorWay.lain(part, { from: "lies", to: null, sets: "held" })),
    ],
    balanced: down.balanced,
    also: [
      ...SIDES.flatMap((side) => [seen.bent(`${side}LowerArm`, HELD, 70, 110), seen.bent(`${side}LowerLeg`, HELD, -2, 15), seen.past(`${side}LowerLeg`, onPart("ground", "top"), AXES.up, HELD, { least: limbs.leg(0.065) })]),
      seen.leans("neck", "hips", AXES.ahead, HELD, { least: 155 }), seen.leans("hips", "leftFoot", AXES.ahead, HELD, { least: 155 }),
    ],
  });
}

/** On the back alone the straight arms, the shoulders and the straight legs come off the ground and stay so. */
function hollowHold(): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const held: IPose = {
    hips: limbs.legs({ y: -0.882, z: -0.538 }), chest: limbs.legs({ z: -0.839 }), arms: OVER, hands: onSides({ fingers: FINGERS.flat, at: OVERHEAD }), feet: [floorWay.chestUp(limbs.leg(0.183)), ...SIDES.map((side) => floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.376, z: 0.344 })))],
  };
  return setCase("trunk-hold-hollow-hold", {
    positions: [...down.positions, { ...held, name: "hollow", arrives: 1.2 }, { ...held, name: "held", arrives: 2.5 }, { ...floorWay.lying(), name: "lies", arrives: 1.2 }],
    contacts: [
      ...down.contacts, down.on("seat", null), down.on("lowerBack", null), ...SIDES.flatMap((side) => [down.on(`${side}Heel`, "supine"), down.on(`${side}ToePads`, "supine"), footing(`${side}Heel`, limbs.legs({ z: 0.376 }), { from: "lies", to: null, sets: "held" })]).filter(({ from, to }) => from !== to),
      ...["upperBack", "headBack"].map((part) => floorWay.lain(part, { from: "lies", to: null, sets: "held" })),
    ],
    balanced: down.balanced,
    also: SIDES.flatMap((side) => [
      ...["Foot", "Hand"].map((part) => seen.past(`${side}${part}`, onPart("ground", "top"), AXES.up, ["set/hollow", "set/held"], { least: limbs.leg(0.087) })), seen.bent(`${side}LowerLeg`, "set/held", -2, 15), seen.bent(`${side}LowerArm`, "set/held", -2, 15),
      seen.moved(`${side}Foot`, "set/hollow", "set/held", { most: limbs.leg(0.043) }),
    ]),
  });
}

/** On the back with arms and thighs upright, one arm and the leg of the other side go down until they are just off the ground, and then the other two. */
function deadBug(side: AutoMovieBodySide): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const other: AutoMovieBodySide = otherOf(side);
  const thighUp = (leg: AutoMovieBodySide) => [floorWay.raised(`${leg}LowerLeg`, limbs.legs({ y: 0.581, z: -0.538 })), floorWay.raised(`${leg}Foot`, limbs.legs({ y: 0.581, z: -0.086 }))];
  const ready: IPose = { ...floorWay.lying(), arms: UPRIGHT, hands: onSides({ fingers: FINGERS.flat, at: AHEAD_OF }), feet: [floorWay.chestUp(limbs.leg(0.118)), ...SIDES.flatMap(thighUp)] };
  const crossed = (arm: AutoMovieBodySide): IPose => {
    const leg: AutoMovieBodySide = otherOf(arm);
    return { ...ready, hands: { ...ready.hands, [arm]: { fingers: FINGERS.flat, at: OVERHEAD } }, feet: [floorWay.chestUp(limbs.leg(0.118)), ...thighUp(arm), floorWay.raised(`${leg}Foot`, limbs.legs({ y: 0.161, z: 0.376 }))] };
  };
  const turns = [{ arm: side, n: 1 }, { arm: other, n: 2 }];
  return setCase(`trunk-hold-dead-bug-${side}`, {
    positions: [
      ...down.positions, { ...ready, name: "ready", arrives: 1.2 },
      ...turns.flatMap(({ arm, n }) => [{ ...crossed(arm), name: `bottom${n}`, arrives: 1.4 }, { ...crossed(arm), name: `held${n}`, arrives: 0.3 }, { ...ready, name: `top${n}`, arrives: 1 }, { ...ready, name: `rest${n}`, arrives: 0.5 }]),
    ],
    contacts: [...down.contacts, ...BACK.map((part) => down.on(part, null)), ...FEET.map((part) => down.on(part, "supine")).filter(({ from, to }) => from !== to)],
    balanced: down.balanced,
    also: turns.flatMap(({ arm, n }) => {
      const leg: AutoMovieBodySide = otherOf(arm);
      return [
        seen.past(`${arm}Hand`, onPart("ground", "top"), AXES.up, `set/bottom${n}`, { least: 0, most: limbs.arm(0.517) }), seen.past(`${leg}Foot`, onPart("ground", "top"), AXES.up, `set/bottom${n}`, { least: 0, most: limbs.leg(0.268) }),
        seen.bent(`${leg}LowerLeg`, `set/bottom${n}`, -2, 15), seen.bent(`${arm}LowerLeg`, `set/bottom${n}`, 75, 105),
        seen.leans(`${leg}UpperArm`, `${leg}Hand`, AXES.up, `set/bottom${n}`, { most: 20 }), seen.leans(`${arm}UpperLeg`, `${arm}LowerLeg`, AXES.up, `set/bottom${n}`, { most: 20 }),
        ...SIDES.flatMap((limb) => [seen.leans(`${limb}UpperArm`, `${limb}Hand`, AXES.up, `set/top${n}`, { most: 20 }), seen.leans(`${limb}UpperLeg`, `${limb}LowerLeg`, AXES.up, `set/top${n}`, { most: 20 })]),
      ];
    }),
  });
}

/** On the front the straight arms and legs rise together while the trunk stays down. */
function superman(): IStagedCase {
  const down: floorWay.IWay = floorWay.prone();
  // The ground is ahead of the chest.
  const flown = (ahead: number, y: number): IPose => ({
    ...floorWay.flat(), arms: OVER, hands: onSides({ fingers: FINGERS.flat, at: { ...OVERHEAD, ahead, palm: AXES.ahead } }), feet: [floorWay.chestUp(limbs.leg(0.129)), ...SIDES.map((side) => floorWay.raised(`${side}Foot`, limbs.legs({ y, z: -0.925 })))],
  });
  return setCase("trunk-hold-superman", {
    positions: [
      ...down.positions, { ...flown(0.06, 0.108), name: "long", arrives: 1.2 },
      ...TWICE.flatMap((n) => [{ ...flown(-0.09, 0.258), name: `top${n}`, arrives: 1 }, { ...flown(-0.09, 0.258), name: `held${n}`, arrives: 0.5 }, { ...flown(0.06, 0.108), name: `bottom${n}`, arrives: 1.4 }]),
    ],
    contacts: [...down.contacts, ...["abdomen", "sternum"].map((part) => down.on(part, null)), ...SIDES.map((side) => down.on(`${side}ToePads`, "prone"))],
    balanced: down.balanced,
    also: TWICE.flatMap((n) => SIDES.flatMap((side) => [
      ...["Hand", "Foot"].map((part) => seen.moved(`${side}${part}`, `set/bottom${n}`, `set/top${n}`, { least: limbs.leg(0.054) }, AXES.up)), seen.bent(`${side}LowerLeg`, `set/top${n}`, -2, 15), seen.bent(`${side}LowerArm`, `set/top${n}`, -2, 15),
    ])),
  });
}

/** Both palms on the edge of a bench behind the body and both heels far ahead, the elbows lower the hips in front of the bench. */
function benchDip(variant: string, low: NonNullable<setCase.IPosition["hips"]>, chest: number, elbow: readonly [number, number]): IStagedCase {
  const top: IPose = { hips: limbs.legs({ y: -0.473, z: -0.108 }), chest: limbs.legs({ z: -0.183 }), arms: HANGING, hands: FLAT };
  const bottom: IPose = { ...top, hips: low, chest: limbs.legs({ z: chest }) };
  const stands: IPose = { ...top, hips: limbs.legs({ y: -0.43, z: -0.086 }), chest: limbs.legs({ z: -0.151 }) };
  const step = (side: AutoMovieBodySide): IPose => ({ ...stands, feet: [footRaised(side, limbs.legs({ y: 0.065, z: HEELS / 2 }))] });
  return setCase(`trunk-hold-bench-dip${variant}`, {
    positions: [
      { ...stands, name: "props", arrives: 0.9 }, { ...step("right"), name: "rightOut", arrives: 0.3 }, { ...stands, name: "rightAhead", arrives: 0.3 }, { ...step("left"), name: "leftOut", arrives: 0.3 }, { ...top, name: "ready", arrives: 0.4 },
      ...TWICE.flatMap((n) => [{ ...bottom, name: `bottom${n}`, arrives: 1.4 }, { ...bottom, name: `held${n}`, arrives: 0.3 }, { ...top, name: `top${n}`, arrives: 1 }, { ...top, name: `rest${n}`, arrives: 0.5 }]),
    ],
    contacts: SIDES.flatMap((side) => {
      const [leaves, comes] = side === "right" ? ["props", "rightAhead"] : ["rightAhead", "ready"];
      return [
        footing(`${side}Heel`, {}, { from: "begin", to: leaves, sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: leaves, sets: null }), footing(`${side}Heel`, limbs.legs({ z: HEELS }), { from: comes, to: null, sets: null }),
        floorWay.palm(side, limbs.legs({ x: 0.269, z: 0.108 }), { from: "props", to: null, sets: "still" }, shifted(onPart("bench", "top"), undefined, turnedBy("y", -90))),
      ];
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "props" }],
    beside: () => [placeModel({
      declaration: AutoMovieArchetypeBench.create({ location: here(), id: "bench", length: 1.25, height: 0.43, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 }, 1), at: { x: 0, y: 0, z: -0.4 }, facing: 90, fixed: true,
    })],
    also: TWICE.flatMap((n) => [
      ...SIDES.flatMap((side) => [seen.bent(`${side}LowerArm`, `set/bottom${n}`, ...elbow), seen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25)]),
      seen.past("seat", onPart("bench", "top"), AXES.ahead, `set/bottom${n}`, { least: limbs.metre(0.15) }), seen.moved("hips", `set/bottom${n}`, `set/top${n}`, elbow[0] > 60 ? { least: limbs.metre(0.12) } : { least: limbs.metre(0.02), most: limbs.metre(0.12) }, AXES.up),
    ]),
  });
}

const TWICE: readonly number[] = [1, 2];
const BACK: readonly string[] = ["seat", "lowerBack", "upperBack", "headBack"];
const HELD = ["set/plank2", "set/held"] as const;

/** Legs ahead to the heels of a bench dip. */
const HEELS: number = 0.667;

const OVER = [170, 0] as const;
const UPRIGHT = [90, 0] as const;
const FLAT = onSides({ fingers: FINGERS.flat });

/** A long arm beside the head, and one square to the chest. */
const OVERHEAD: handAt.IPlace = { ...limbs.reach(0.259, 1.31, 0.086), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } };
const AHEAD_OF: handAt.IPlace = { ...limbs.reach(0.345, 0.345, 0.983), fingers: AXES.ahead, palm: { x: -1, y: 0, z: 0 } };
