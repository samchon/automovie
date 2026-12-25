import { AutoMovieArchetypeParallelBars, AutoMovieArchetypePullUpBar, AutoMovieArchetypeStillRings } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/**
 * Exercises on a bar, on two bars and on rings. The person reaches up on the toes, grips, and lets
 * the feet go. All metres, degrees and seconds are chosen for a body whose palms reach 2.01 m high
 * from flat feet. Its places grow with whoever acts, and what stands there has its own size.
 */
export function barCases(): readonly IStagedCase[] {
  return [
    pullUp("bar-pull-up-overhand", { width: 0.6 }), pullUp("bar-pull-up-underhand", { width: 0.4, turn: 180 }),
    { ...asPerson(pullUp("bar-pull-up", { width: 0.5, height: 1.75 }), "f-small"), name: "bar-pull-up-small" },
    pullUp("hang-neutral-pull-up", { on: (side) => ({ on: onPart(APPARATUS, sided("bar", side)), x: BAR, turn: side === "left" ? 0 : 180, radius: 0.017 }), beside: () => [twoBars(HEIGHT, 0.42, 0.034, [1.2, 1.1])] }),
    kneeRaise(), legRaise("level", 0), legRaise("high", 35), hangs("bar-stay-hanging", 0.4), hangs("apparatus-hold-bar", 2), hangs("apparatus-dead-hang", 2),
    hangs("apparatus-ring-hang", 2, { on: (side) => ({ on: onPart(APPARATUS, `${side}Grip`), radius: RING / 2 }), beside: () => [rings()] }),
    swing(20, [8, -14, 20, -20]), swing(60, [15, -28, 42, -52, 60, -60]), dip(), supportedKneeRaise(), invertedRow(),
  ];
}

/** The chin goes over the bar twice, and the arms are long again after each time. */
function pullUp(name: string, { width = 0.5, turn, height, ...hold }: { readonly width?: number; readonly turn?: number; readonly height?: number } & Partial<IHold>): IStagedCase {
  const rises: number = 0.56;
  // The body goes up behind the bar, so that the face clears it.
  const top: IPose = { hips: limbs.metres({ y: rises, z: 0.12 }), chest: limbs.metres({ z: -0.05 }), arms: REACHED, hands: GRIPPED, feet: hanging(rises, 0.1) };
  return hung(name, { ...gym(width, { turn, height }), ...hold }, TWICE.flatMap((n) => [{ ...top, name: `top${n}`, arrives: 1.1 }, { ...HUNG, name: `bottom${n}`, arrives: 1.1 }]), {
    also: (bar) => TWICE.flatMap((n) => [
      seen.past("chin", bar("left"), AXES.up, `set/top${n}`, { least: 0 }), seen.past("chin", bar("left"), AXES.up, `set/bottom${n}`, { most: limbs.metre(-0.2) }),
      ...SIDES.map((side) => seen.bent(`${side}LowerArm`, `set/bottom${n}`, -2, 25)),
    ]),
  });
}

/** Both thighs come up until they are level, with hanging shanks. */
function kneeRaise(): IStagedCase {
  const raised: IPose = { ...HUNG, hips: limbs.metres({ y: 0.05, z: 0.02 }), chest: limbs.metres({ z: 0.06 }), feet: SIDES.flatMap((side) => [floorWay.raised(`${side}LowerLeg`, limbs.metres({ y: 1.04, z: 0.43 })), floorWay.raised(`${side}Foot`, limbs.metres({ y: 0.61, z: 0.43 }))]) };
  return hung("bar-hanging-knee-raise", gym(0.6), TWICE.flatMap((n) => [{ ...raised, name: `raised${n}`, arrives: 0.8 }, { ...HUNG, name: `lowered${n}`, arrives: 0.8 }]), {
    also: () => TWICE.flatMap((n) => SIDES.flatMap((side) => [
      seen.past(`${side}LowerLeg`, `${side}UpperLeg`, AXES.up, `set/raised${n}`, { least: 0 }), seen.bent(`${side}LowerLeg`, `set/raised${n}`, 70, 110),
    ])),
  });
}

/** Both straight legs come up ahead, to some degrees over the level. */
function legRaise(name: string, over: number): IStagedCase {
  const angle: number = (over * Math.PI) / 180;
  const top: IPose = {
    ...HUNG, hips: limbs.metres({ y: 0.05, z: 0 }), chest: limbs.metres({ z: 0.02 }), feet: SIDES.map((side) => floorWay.raised(`${side}Foot`, limbs.metres({ y: 0.99 + LEG * Math.sin(angle), z: LEG * Math.cos(angle) }))),
  };
  return hung(`hang-leg-raise-${name}`, gym(0.5), TWICE.flatMap((n) => [{ ...top, name: `top${n}`, arrives: 1.2 }, { ...top, name: `held${n}`, arrives: 0.4 }, { ...HUNG, name: `bottom${n}`, arrives: 1.6 }]), {
    also: () => TWICE.flatMap((n) => SIDES.flatMap((side) => [
      seen.leans(`${side}UpperLeg`, `${side}Foot`, AXES.up, `set/top${n}`, { least: 78 - over, most: 102 - over }), seen.bent(`${side}LowerLeg`, `set/top${n}`, -2, 15), seen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25),
    ])),
  });
}

/** The person hangs with long arms, and stays so to the end. */
function hangs(name: string, seconds: number, hold: IHold = gym(0.6)): IStagedCase {
  return hung(name, hold, [{ ...HUNG, name: "held", arrives: seconds }], {
    stays: true,
    also: () => SIDES.flatMap((side) => [
      seen.past(`${side}Palm`, "crown", AXES.up, ["set/hang", "set/held"], { least: limbs.metre(0.1) }), seen.bent(`${side}LowerArm`, ["set/hang", "set/held"], -2, 25), seen.leans(onPart("a"), "neck", AXES.up, ["set/hang", "set/held"], { most: 18 }),
    ]),
  });
}

/** The long body swings under the bar, ahead and back, farther each time, until it reaches some degrees. */
function swing(amplitude: number, degrees: readonly number[]): IStagedCase {
  const outs: readonly setCase.IPosition[] = degrees.map((angle, index) => {
    const [ahead, up] = [Math.sin((angle * Math.PI) / 180), 1 - Math.cos((angle * Math.PI) / 180)];
    return {
      ...HUNG, name: `out${index}`, arrives: index === 0 ? 0.8 : 1.13, hips: limbs.metres({ y: 0.05 + 1.09 * up, z: 0.1 + 1.09 * ahead }), chest: limbs.metres({ z: 0.1 + 0.78 * ahead }),
      feet: SIDES.map((side) => floorWay.raised(`${side}Foot`, limbs.metres({ y: 0.13 + 1.94 * up, z: 0.12 + 1.94 * ahead }))),
    };
  });
  return hung(`apparatus-swing-${amplitude}`, gym(0.6), outs, {
    stays: true,
    also: (bar) => [outs.length - 2, outs.length - 1].map((index) => seen.leans(onPart("a"), bar("left"), AXES.up, `set/out${index}`, { least: amplitude - 10, most: amplitude + 10 })),
  });
}

/** From a support on straight arms the elbows bend square between two bars, and press the body up again. */
function dip(): IStagedCase {
  const bottom: IPose = { hips: limbs.metres({ y: 0.04, z: -0.05 }), chest: limbs.metres({ z: 0.1 }), arms: HANGING, hands: GRIPPED, feet: SIDES.map((side) => footRaised(side, limbs.metres({ y: 0.25, z: -0.3 }))) };
  return supported("bar-dip", TWICE.flatMap((n) => [{ ...bottom, name: `bottom${n}`, arrives: 0.8 }, { ...SUPPORT, name: `top${n}`, arrives: 0.7 }]), TWICE.flatMap((n) => [
    ...SIDES.flatMap((side) => [seen.bent(`${side}LowerArm`, `set/bottom${n}`, 70, 110), seen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25)]), seen.moved("neck", `set/bottom${n}`, `set/top${n}`, { least: limbs.metre(0.1) }, AXES.up),
  ]));
}

/** On straight arms between two bars, both thighs come up until they are level. */
function supportedKneeRaise(): IStagedCase {
  const raised: IPose = {
    ...SUPPORT, hips: limbs.metres({ y: 0.19, z: -0.09 }), chest: limbs.metres({ z: -0.03 }), feet: SIDES.flatMap((side) => [floorWay.raised(`${side}LowerLeg`, limbs.metres({ y: 1.18, z: 0.33 })), floorWay.raised(`${side}Foot`, limbs.metres({ y: 0.75, z: 0.33 }))]),
  };
  const lowered: IPose = { ...SUPPORT, feet: hanging(0.19, 0) };
  return supported("bar-supported-knee-raise", TWICE.flatMap((n) => [{ ...raised, name: `raised${n}`, arrives: 0.8 }, { ...lowered, name: `lowered${n}`, arrives: 0.7 }]),
    TWICE.flatMap((n) => SIDES.map((side) => seen.past(`${side}LowerLeg`, `${side}UpperLeg`, AXES.up, `set/raised${n}`, { least: 0 }))));
}

/** Under a low bar, on the heels alone, the arms draw the straight body up to it. */
function invertedRow(): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  const bottom: IPose = { hips: limbs.metres({ y: -0.77, z: -0.535 }), chest: limbs.metres({ z: -0.8 }), arms: HANGING, hands: GRIPPED, feet: [floorWay.chestUp(limbs.metre(0.19))] };
  const top: IPose = { hips: limbs.metres({ y: -0.545, z: -0.475 }), chest: limbs.metres({ z: -0.73 }), arms: HANGING, hands: GRIPPED, feet: [floorWay.chestUp(limbs.metre(0.49))] };
  const leans: IPose = { hips: limbs.metres({ y: -0.82, z: -0.5 }), chest: limbs.metres({ z: -0.775 }), arms: HANGING, hands: GRIPPED };
  return setCase("hang-inverted-row", {
    positions: [
      ...down.positions, { ...leans, name: "leans", arrives: 0.8, hands: onSides({ fingers: FINGERS.eased }) }, { ...leans, name: "steps", arrives: 0.4, feet: SIDES.map((side) => footRaised(side, limbs.metres({ y: 0.06, z: 0.18 }))) }, { ...leans, name: "planted", arrives: 0.4 },
      { ...bottom, name: "long", arrives: 0.8 }, ...TWICE.flatMap((n) => [{ ...top, name: `top${n}`, arrives: 1.2 }, { ...top, name: `held${n}`, arrives: 0.4 }, { ...bottom, name: `bottom${n}`, arrives: 1.6 }]),
      { ...bottom, name: "sits", arrives: 0.6, hips: limbs.metres({ y: -0.82, z: -0.52 }) }, { ...floorWay.lying(), name: "lies", arrives: 0.8, hips: limbs.metres({ y: -0.83, z: -0.52 }), chest: limbs.metres({ z: -0.82 }) },
    ],
    contacts: [
      ...down.contacts, down.on("seat", "planted"), ...SIDES.flatMap((side) => [down.on(`${side}Heel`, "leans"), down.on(`${side}ToePads`, "leans"), footing(`${side}Heel`, limbs.metres({ z: 0.36 }), { from: "planted", to: null, sets: null })]),
      ...SIDES.map((side) => barGrip.touch(side, { on: onPart(APPARATUS, "bar"), radius: THICK / 2, x: 0.3 * outOf(side) }, { from: "leans", to: "sits", sets: "seated" })),
      floorWay.lain("seat", { from: "sits", to: null, sets: "bottom2" }), ...["lowerBack", "upperBack", "headBack"].map((part) => floorWay.lain(part, { from: "lies", to: null, sets: "sits" })),
    ],
    balanced: down.balanced, beside: () => [pullUpBar(0.76, -0.8)],
    also: TWICE.flatMap((n) => [
      seen.past("sternum", onPart(APPARATUS, "bar"), AXES.up, `set/top${n}`, { least: limbs.metre(-0.15), most: limbs.metre(0.05) }), seen.moved("chest", `set/bottom${n}`, `set/top${n}`, { least: limbs.metre(0.25) }, AXES.up),
      ...SIDES.flatMap((side) => [seen.bent(`${side}LowerArm`, `set/top${n}`, 90, 145), seen.bent(`${side}LowerArm`, `set/bottom${n}`, -2, 25), seen.bent(`${side}LowerLeg`, `set/top${n}`, -2, 18)]),
      ...["seat", "upperBack"].map((part) => seen.past(part, onPart("ground", "top"), AXES.up, `set/bottom${n}`, { least: 0.02 })),
    ]),
  });
}

/** What the hands hold, and what stands there. */
interface IHold {
  readonly on: (side: AutoMovieBodySide) => barGrip.IPlace;
  readonly beside: () => readonly IPlacedModel[];
}

/** Up on the toes, grip and hang, some moves, and back down on the feet unless the person stays there. */
function hung(name: string, { on, beside }: IHold, moves: readonly setCase.IPosition[], { stays = false, also }: { readonly stays?: boolean; readonly also: (bar: (side: AutoMovieBodySide) => seen.IPart) => NonNullable<setCase.ISet["also"]> }): IStagedCase {
  const last: string = moves.at(-1)!.name;
  return setCase(name, {
    positions: [
      { ...TIPTOE, name: "reaches", arrives: 0.8, hands: onSides({ fingers: FINGERS.eased }) }, { ...TIPTOE, name: "grips", arrives: 0.3, hands: GRIPPED }, { ...HUNG, name: "hang", arrives: 0.5 }, ...moves,
      ...(stays ? [] : [{ ...TIPTOE, name: "lands", arrives: 0.5, hands: GRIPPED }, { ...TIPTOE, name: "lets", arrives: 0.3, hands: onSides({ fingers: FINGERS.eased }) }, { name: "rest", arrives: 0.8, hips: {}, arms: HANGING }]),
    ],
    contacts: [
      ...SIDES.flatMap((side) => [
        footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "grips", sets: null }), barGrip.touch(side, on(side), { from: "reaches", to: stays ? null : "lets", sets: "still" }),
        ...(stays ? [] : [footing(`${side}ToePads`, {}, { from: "lands", to: null, sets: last }), footing(`${side}Heel`, {}, { from: "rest", to: null, sets: "lets" })]),
      ]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "reaches" }, ...(stays ? [] : [{ bodies: ["a"], from: "lets", to: null } as const])],
    beside,
    also: [
      ...SIDES.map((side) => seen.past(`${side}ToePads`, onPart("ground", "top"), AXES.up, ["set/hang", `set/${last}`], { least: limbs.metre(0.01) })), ...also((side) => on(side).on),
    ],
  });
}

/** Between two bars, up into a support on straight arms, some moves, and back down on the feet. */
function supported(name: string, moves: readonly setCase.IPosition[], also: NonNullable<setCase.ISet["also"]>): IStagedCase {
  const last: string = moves.at(-1)!.name;
  return setCase(name, {
    positions: [
      { name: "reaches", arrives: 0.7, hips: {}, arms: HANGING, hands: onSides({ fingers: FINGERS.eased }) }, { name: "grips", arrives: 0.3, hips: limbs.metres({ y: -0.05, z: -0.03 }), arms: HANGING, hands: GRIPPED },
      { ...SUPPORT, name: "support", arrives: 0.7 }, ...moves, { name: "lands", arrives: 0.6, hips: limbs.metres({ y: -0.04, z: -0.02 }), arms: HANGING, hands: GRIPPED }, { name: "stood", arrives: 0.5, hips: {}, arms: HANGING, hands: onSides({ fingers: FINGERS.eased }) }, { name: "rest", arrives: 0.5, hips: {}, arms: HANGING },
    ],
    contacts: SIDES.flatMap((side) => [
      footing(`${side}Heel`, {}, { from: "begin", to: "grips", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "grips", sets: null }),
      // The palm lies on the bar from its inner side, with the fingers over the outer one.
      barGrip.touch(side, { on: onPart(APPARATUS, sided("bar", side)), turn: side === "left" ? 180 : 0, radius: 0.02 }, { from: "reaches", to: "stood", sets: "still" }),
      footing(`${side}ToePads`, {}, { from: "lands", to: null, sets: last }), footing(`${side}Heel`, {}, { from: "stood", to: null, sets: "lands" }),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "grips" }, { bodies: ["a"], from: "stood", to: null }],
    beside: () => [twoBars(1.05, 0.55, 0.04, [0.6, 0.4])], also,
  });
}

/** A gym bar that the hands hold some metres apart. */
function gym(width: number, { turn, height = HEIGHT }: { readonly turn?: number | undefined; readonly height?: number | undefined } = {}): IHold {
  return { on: (side) => ({ on: onPart(APPARATUS, "bar"), radius: THICK / 2, x: (width / 2) * outOf(side), ...(turn === undefined ? {} : { turn }) }), beside: () => [pullUpBar(height, BAR)] };
}

function pullUpBar(height: number, z: number): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypePullUpBar.create({ location: here(), id: APPARATUS, kind: "gym", height, length: 1.15, diameter: THICK, upright: 0.03, mass: 27.5 }), at: { x: 0, y: 0, z }, fixed: true });
}

function twoBars(height: number, spacing: number, diameter: number, [length, posts]: readonly [number, number]): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeParallelBars.create({ location: here(), id: APPARATUS, kind: "dipStation", spacing, upright: 0.025, mass: 30, height, diameter, length, posts }, 1), at: { x: 0, y: 0, z: 0 }, fixed: true });
}

/** The lower inner edge of both rings hangs as high as the gym bar. */
function rings(): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeStillRings.create({ location: here(), id: APPARATUS, mass: 147, ringMass: 0.3, strapMass: 0.15, cableMass: 0.3, innerHeight: HEIGHT, diameter: RING }, 1), at: { x: 0, y: 0, z: BAR }, fixed: true });
}

/** Both feet under a body that has gone up by some metres, as `limbs.metres` counts them. */
function hanging(y: number, z: number): readonly IAutoMovieMotionPlacing[] {
  return SIDES.map((side) => footRaised(side, limbs.metres({ y, z })));
}

function sided(name: string, side: AutoMovieBodySide): string {
  return `${name}${side === "left" ? "Left" : "Right"}`;
}

const APPARATUS: string = "apparatus";
const TWICE: readonly number[] = [1, 2];

/** Metres from the ground to the bar, from the feet ahead to it, and from the hip to the ankle. */
const HEIGHT: number = 2.07;
const BAR: number = 0.12;
const LEG: number = 0.86;

/** Metres across the gym bar and across the tube of a ring. */
const THICK: number = 0.031;
const RING: number = 0.028;

const REACHED = [175, 5] as const;
const GRIPPED = onSides({ fingers: FINGERS.gripped });
const TIPTOE: IPose = { hips: limbs.metres({ y: 0.05, z: 0.03 }), arms: REACHED };

/** The whole body under the bar with long arms, its feet a hand's breadth off the ground. */
const HUNG: IPose = { hips: limbs.metres({ y: 0.05, z: 0.1 }), arms: REACHED, hands: GRIPPED, feet: hanging(0.05, 0.1) };

/** The body over both hands with long arms, and the shanks back. */
const SUPPORT: IPose = { hips: limbs.metres({ y: 0.19, z: -0.02 }), chest: limbs.metres({ z: 0.02 }), arms: HANGING, hands: GRIPPED, feet: SIDES.map((side) => footRaised(side, limbs.metres({ y: 0.4, z: -0.3 }))) };
