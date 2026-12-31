import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

/** Down onto the hands and up again, and stances on hands and feet. All lengths, degrees and seconds are chosen. */
export function floorStationCases(palm = floorWay.palm): readonly IStagedCase[] {
  const jump = burpee(palm);
  return [jump, asPerson(jump, "f-small"), holds("plank"), holds("downwardDog")];
}

/** Hands down, both feet jump back, the chest goes to the ground and up again, both feet jump to the hands, and the body leaps with the arms up. */
function burpee(palm: typeof floorWay.palm): IStagedCase {
  const crouch: setCase.IPose = { hips: limbs.legs({ y: -0.452, z: -0.129 }), chest: limbs.legs({ z: 0.194 }), arms: HANGING, hands: onSides.FREE };
  const flight: number = 0.4;
  const apex: number = (STAGE_GRAVITY * flight * flight) / 8;
  const kicks = (z: number, y: number): setCase.IPose => ({ hips: limbs.legs({ y: -0.43, z: 0 }), chest: limbs.legs({ z: 0.301 }), arms: HANGING, hands: onSides.FREE, feet: SIDES.map((side) => footRaised(side, limbs.legs({ y, z }))) });
  const chest: setCase.IPose = { hips: limbs.legs({ y: -0.86, z: 0.108 }), chest: limbs.legs({ z: 0.43 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.151))] };
  return setCase("floor-burpee", {
    positions: [
      { ...crouch, name: "palms1", arrives: 1 }, { ...kicks(BACK / 2, 0.108), name: "kicks1", arrives: 0.3 }, { ...floorWay.front(), name: "plank1", arrives: 0.3 },
      { ...chest, name: "chest1", arrives: 1 }, { ...chest, name: "held1", arrives: 0.2 }, { ...floorWay.front(), name: "press1", arrives: 1 },
      { ...kicks(BACK / 2, 0.108), name: "draws1", arrives: 0.3 }, { ...crouch, name: "tuck1", arrives: 0.3 }, { hips: limbs.legs({ y: -0.387, z: -0.129 }), chest: limbs.legs({ z: 0.108 }), arms: [40, 10], name: "drive1", arrives: 0.12 },
      { hips: limbs.legs({ y: 0.054 }), arms: UP, name: "takeoff1", arrives: 0.3 }, { hips: null, arms: UP, feet: SIDES.map((side) => footRaised(side, { y: apex + 0.03 })), name: "apex1", arrives: flight / 2 },
      { hips: null, arms: UP, name: "landed1", arrives: flight / 2 }, { hips: limbs.legs({ y: -0.129, z: -0.086 }), chest: limbs.legs({ z: 0.022 }), arms: [30, 10], sets: "landed1", name: "absorbed1", arrives: 0.3 }, { ...setCase.STANDS, name: "stood", arrives: 0.6 },
    ],
    contacts: SIDES.flatMap((side) => [
      palm(side, limbs.legs({ x: 0.237, z: 0.538 }), { from: "palms1", to: "tuck1", sets: "still" }), footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "palms1", sets: null }),
      floorWay.tucked(side, limbs.leg(BACK), { from: "plank1", to: "press1", sets: null }), footing(`${side}ToePads`, {}, { from: "tuck1", to: "takeoff1", sets: null }),
      ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "landed1", to: null, sets: null })),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "palms1" }, { bodies: ["a"], from: "stood", to: null }],
    also: [
      ...["plank1", "press1"].flatMap((when) => [bodySeen.leans("hips", "neck", AXES.ahead, `set/${when}`, { most: 32 }), bodySeen.leans("leftFoot", "hips", AXES.ahead, `set/${when}`, { most: 32 })]),
      bodySeen.past("sternum", GROUND_TOP, AXES.up, "set/chest1", { least: limbs.leg(-0.01), most: limbs.leg(0.053) }), ...SIDES.map((side) => bodySeen.past(`${side}Sole`, GROUND_TOP, AXES.up, "set/apex1", { least: limbs.leg(0.054) })),
      ...SIDES.map((side) => bodySeen.past(`${side}Palm`, GROUND_TOP, AXES.up, ["set/palms1", "set/tuck1"], { least: limbs.arm(-0.034), most: limbs.arm(0.051) })),
    ],
  });
}

/** A stance on hands and feet for two seconds: one line from the head to the heels, or the hips high over both. */
function holds(kind: "plank" | "downwardDog"): IStagedCase {
  const dog: boolean = kind === "downwardDog";
  const pose: setCase.IPose = dog ? { hips: limbs.legs({ y: -0.048, z: -0.108 }), chest: limbs.legs({ z: 0.075 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.677))] } : floorWay.front();
  const down: floorWay.IWay = floorWay.plank(dog ? { back: -0.42, passes: { hips: limbs.legs({ y: -0.194, z: -0.108 }), chest: limbs.legs({ z: 0.097 }) }, pose } : {});
  const held = ["set/plank", "set/held"] as const;
  return setCase(`floor-hold-${kind}`, {
    positions: [...down.positions, { ...pose, name: "held", arrives: 2 }], contacts: [...down.contacts, ...SIDES.flatMap((side) => [down.on(`${side}Palm`, null), down.on(`${side}ToePads`, null)])], balanced: down.balanced,
    also: [
      ...SIDES.flatMap((side) => [bodySeen.bent(`${side}LowerArm`, held, -5, 15), bodySeen.bent(`${side}LowerLeg`, held, -5, 15), bodySeen.past(`${side}Heel`, GROUND_TOP, AXES.up, held, dog ? { least: -0.02, most: 0.03 } : { least: limbs.metre(0.05) })]),
      ...(dog ? [bodySeen.past("hips", "neck", AXES.up, held, { least: limbs.leg(0.216) }), bodySeen.past("hips", "leftFoot", AXES.up, held, { least: limbs.leg(0.646) })]
        : [bodySeen.leans("hips", "neck", AXES.ahead, held, { most: 32 }), bodySeen.leans("leftFoot", "hips", AXES.ahead, held, { most: 32 }), bodySeen.past("seat", GROUND_TOP, AXES.up, held, { least: limbs.leg(0.216), most: limbs.leg(0.698) })]),
    ],
  });
}

const UP = [170, 5] as const;

/** Legs by which the feet go back into the front support. */
const BACK: number = -0.925;
