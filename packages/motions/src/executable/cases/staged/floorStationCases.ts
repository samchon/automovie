import type { AutoMovieHumanSide } from "@automovie/interface";

import { onPart } from "../../../internal/test/staging/onPart";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { setCase } from "./setCase";

type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/** Down onto the hands and up again, and stances on hands and feet. All metres, degrees and seconds are chosen for the grown person of the cases. */
export function floorStationCases(): readonly IStagedCase[] {
  return [asPerson(burpee(), "m-average"), asPerson(burpee(), "f-small"), holds("plank"), holds("downwardDog")];
}

/** Hands down, both feet jump back, the chest goes to the ground and up again, both feet jump to the hands, and the body leaps with the arms up. */
function burpee(): IStagedCase {
  const crouch: IPose = { hips: { y: -0.42, z: -0.12 }, chest: { z: 0.18 }, arms: LOOSE, hands: FREE };
  const flight: number = 0.4;
  const apex: number = (9.81 * flight ** 2) / 8;
  const kicks = (z: number, y: number): IPose => ({ hips: { y: -0.4, z: 0 }, chest: { z: 0.28 }, arms: LOOSE, hands: FREE, feet: SIDES.map((side) => footRaised(side, { y, z })) });
  const chest: IPose = { hips: { y: -0.8, z: 0.1 }, chest: { z: 0.4 }, arms: LOOSE, hands: FREE, feet: [floorWay.chestUp(0.14)] };
  return setCase("floor-burpee", {
    positions: [
      { ...crouch, name: "palms1", arrives: 1 }, { ...kicks(BACK / 2, 0.1), name: "kicks1", arrives: 0.3 }, { ...floorWay.front(), name: "plank1", arrives: 0.3 },
      { ...chest, name: "chest1", arrives: 1 }, { ...chest, name: "held1", arrives: 0.2 }, { ...floorWay.front(), name: "press1", arrives: 1 },
      { ...kicks(BACK / 2, 0.1), name: "draws1", arrives: 0.3 }, { ...crouch, name: "tuck1", arrives: 0.3 }, { hips: { y: -0.36, z: -0.12 }, chest: { z: 0.1 }, arms: [40, 10], name: "drive1", arrives: 0.12 },
      { hips: { y: 0.05 }, arms: UP, name: "takeoff1", arrives: 0.3 }, { hips: null, arms: UP, feet: SIDES.map((side) => footRaised(side, { y: apex + 0.03 })), name: "apex1", arrives: flight / 2 },
      { hips: null, arms: UP, name: "landed1", arrives: flight / 2 }, { hips: { y: -0.12, z: -0.08 }, chest: { z: 0.02 }, arms: [30, 10], sets: "landed1", name: "absorbed1", arrives: 0.3 }, { hips: {}, arms: LOOSE, name: "stood", arrives: 0.6 },
    ],
    contacts: SIDES.flatMap((side) => [
      floorWay.palm(side, { x: 0.22, z: 0.5 }, { from: "palms1", to: "tuck1", sets: "still" }), footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "palms1", sets: null }),
      floorWay.tucked(side, BACK, { from: "plank1", to: "press1", sets: null }), footing(`${side}ToePads`, {}, { from: "tuck1", to: "takeoff1", sets: null }),
      ...["Heel", "ToePads"].map((part) => footing(`${side}${part}`, {}, { from: "landed1", to: null, sets: null })),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "palms1" }, { bodies: ["a"], from: "stood", to: null }],
    also: [
      ...["plank1", "press1"].flatMap((when) => [seen.leans("hips", "neck", seen.AHEAD, `set/${when}`, { most: 32 }), seen.leans("leftFoot", "hips", seen.AHEAD, `set/${when}`, { most: 32 })]),
      seen.past("sternum", onPart("ground", "top"), seen.UP, "set/chest1", { least: -0.01, most: 0.05 }), ...SIDES.map((side) => seen.past(`${side}Sole`, onPart("ground", "top"), seen.UP, "set/apex1", { least: 0.05 })),
      ...SIDES.map((side) => seen.past(`${side}Palm`, onPart("ground", "top"), seen.UP, ["set/palms1", "set/tuck1"], { least: -0.02, most: 0.03 })),
    ],
  });
}

/** A stance on hands and feet for two seconds: one line from the head to the heels, or the hips high over both. */
function holds(kind: "plank" | "downwardDog"): IStagedCase {
  const dog: boolean = kind === "downwardDog";
  const pose: IPose = dog ? { hips: { y: -0.045, z: -0.1 }, chest: { z: 0.07 }, arms: LOOSE, hands: FREE, feet: [floorWay.chestUp(0.63)] } : floorWay.front();
  const down: floorWay.IWay = floorWay.plank(dog ? { back: -0.42, passes: { hips: { y: -0.18, z: -0.1 }, chest: { z: 0.09 } }, pose } : {});
  const held = ["set/plank", "set/held"] as const;
  return setCase(`floor-hold-${kind}`, {
    positions: [...down.positions, { ...pose, name: "held", arrives: 2 }], contacts: [...down.contacts, ...SIDES.flatMap((side) => [down.on(`${side}Palm`, null), down.on(`${side}ToePads`, null)])], balanced: down.balanced,
    also: [
      ...SIDES.flatMap((side) => [seen.bent(`${side}LowerArm`, held, -5, 15), seen.bent(`${side}LowerLeg`, held, -5, 15), seen.past(`${side}Heel`, onPart("ground", "top"), seen.UP, held, dog ? { least: -0.02, most: 0.03 } : { least: 0.05 })]),
      ...(dog ? [seen.past("hips", "neck", seen.UP, held, { least: 0.2 }), seen.past("hips", "leftFoot", seen.UP, held, { least: 0.6 })]
        : [seen.leans("hips", "neck", seen.AHEAD, held, { most: 32 }), seen.leans("leftFoot", "hips", seen.AHEAD, held, { most: 32 }), seen.past("seat", onPart("ground", "top"), seen.UP, held, { least: 0.2, most: 0.65 })]),
    ],
  });
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const LOOSE = [0, 5] as const;
const UP = [170, 5] as const;
const FREE = { left: {}, right: {} } as const;

/** Metres by which the feet go back into the front support. */
const BACK: number = -0.86;
