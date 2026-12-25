import type { AutoMovieBodySide } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barLift as lift } from "./barLift";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { weightHeld as weight } from "./weightHeld";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPosition = setCase.IPosition;

/**
 * Lifts of a barbell of 60 kg that lies ahead of the feet. The person bends down to it, grips it and
 * stands up with it before the exercise begins.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function barbellCases(): readonly IStagedCase[] {
  return [
    pushPress("", 0.17, { least: 0.08, most: 0.3 }), pushPress("-shallow", 0.055, { least: 0.02, most: 0.12 }), thruster(), dumbbellThruster(),
    uprightRow("chest", { bar: 1.28, elbow: 1.4 }, [-0.15, 0.08]), uprightRow("chin", { bar: 1.47, elbow: 1.55 }, [0, 0.25]), sumoDeadlift(), ...SIDES.map(jerk), cleanAndJerk(),
  ];
}

/** The knees dip under an upright trunk, and their push starts the bar off the shoulders. */
function pushPress(variant: string, dips: number, sinks: { readonly least: number; readonly most: number }): IStagedCase {
  return lift(`barbell-push-press${variant}`, "shoulders", TWICE.flatMap((n) => [
    ...pressed(n, dips), { ...OVER, name: `held${n}`, arrives: 0.5 }, { ...RACK, name: `bottom${n}`, arrives: 1.4 }, { ...RACK, name: `rest${n}`, arrives: 0.3 },
  ]), {
    also: TWICE.flatMap((n) => [
      seen.moved("hips", `set/dip${n}`, `set/drive${n}`, { least: limbs.metre(sinks.least), most: limbs.metre(sinks.most) }, AXES.up), seen.leans("hips", "neck", AXES.up, `set/dip${n}`, { most: 15 }), ...onShoulders(`set/dip${n}`), ...overhead(`set/top${n}`),
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, `set/top${n}`, -2, 18)),
    ]),
  });
}

/** A squat with the bar on the shoulders whose drive goes on into the press. */
function thruster(): IStagedCase {
  const low = { ...SQUAT, arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(0.84), limbs.metre(0.14))] } as const;
  return lift("barbell-thruster", "shoulders", TWICE.flatMap((n) => [
    { ...low, name: `bottom${n}`, arrives: 1.2 }, { ...low, name: `held${n}`, arrives: 0.3 }, { ...RACK, name: `driven${n}`, arrives: 0.7 }, { ...OVER, name: `top${n}`, arrives: 0.5 }, { ...OVER, name: `rest${n}`, arrives: 0.5 }, { ...RACK, name: `lowered${n}`, arrives: 0.6 },
  ]), {
    also: TWICE.flatMap((n) => [
      ...squatted(`set/bottom${n}`), ...onShoulders(`set/bottom${n}`), ...onShoulders(`set/driven${n}`), ...overhead(`set/top${n}`), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, `set/driven${n}`, -2, 18)),
    ]),
  });
}

/** The same with a dumbbell in each hand from the first second on. */
function dumbbellThruster(): IStagedCase {
  const rack: handAt.IPlace = { ...limbs.reach(0.414, 0.345, 0.276), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } };
  const at = (place: handAt.IPlace) => onSides({ fingers: FINGERS.gripped, at: place });
  const stands = { hips: {}, arms: HANGING, hands: at(rack) } as const;
  const over = { ...stands, hands: at({ ...rack, ...limbs.reach(0.345, 1.31, 0.034) }) } as const;
  const low = { ...SQUAT, arms: HANGING, hands: at(rack) } as const;
  return setCase("barbell-thruster-dumbbells", {
    positions: [
      { ...stands, name: "ready", arrives: 1.2 },
      ...TWICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 1.4 }, { ...low, name: `held${n}`, arrives: 0.3 }, { ...stands, name: `driven${n}`, arrives: 0.7 }, { ...over, name: `top${n}`, arrives: 0.5 }, { ...over, name: `rest${n}`, arrives: 0.5 }, { ...stands, name: `lowered${n}`, arrives: 0.6 }]),
    ],
    contacts: STANDS, balanced: [{ bodies: ["a", "left", "right"], from: "begin", to: null }], fingers: FINGERS.gripped, beside: () => SIDES.map((side) => weight.dumbbell(side, 6)),
    also: [
      ...SIDES.map(weight.inHand),
      ...TWICE.flatMap((n) => [...squatted(`set/bottom${n}`), ...SIDES.flatMap((side) => [seen.past(`${side}Palm`, "crown", AXES.up, `set/top${n}`, { least: limbs.arm(0.173) }), seen.past(`${side}Palm`, "chin", AXES.up, `set/bottom${n}`, { least: limbs.arm(-0.603), most: limbs.arm(0.172) })])]),
    ],
  });
}

/** The bar goes up close to the body, led by the elbows. */
function uprightRow(to: string, { bar, elbow }: { readonly bar: number; readonly elbow: number }, [least, most]: readonly [number, number]): IStagedCase {
  const grip: number = 0.3;
  const top = { hips: {}, arms: HANGING, hands: GRIPPED, feet: [weight.barAt(grip, limbs.metre(bar), limbs.metre(0.17)), ...SIDES.map((side) => floorWay.raised(`${side}LowerArm`, limbs.metres({ x: 0.43 * outOf(side), y: elbow })))] } as const;
  const low = { ...HANG, feet: [weight.barAt(grip, limbs.metre(0.86), limbs.metre(0.14))] } as const;
  return lift(`barbell-upright-row-${to}`, "thighs", TWICE.flatMap((n) => [
    { ...top, name: `top${n}`, arrives: 1.2 }, { ...top, name: `held${n}`, arrives: 0.5 }, { ...low, name: `bottom${n}`, arrives: 1.4 }, { ...low, name: `rest${n}`, arrives: 0.3 },
  ]), {
    grip,
    also: TWICE.flatMap((n) => [
      seen.leans("hips", "neck", AXES.up, `set/top${n}`, { most: 15 }),
      ...SIDES.flatMap((side) => [
        seen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.up, `set/top${n}`, { least, most }), seen.past(`${side}LowerArm`, `${side}Hand`, AXES.up, `set/top${n}`, { least: limbs.arm(0.035) }),
        seen.moved(gripOf(side), `set/bottom${n}`, `set/top${n}`, { least: limbs.metre(0.35) }, AXES.up), seen.past(gripOf(side), "sternum", AXES.ahead, `set/top${n}`, { least: limbs.metre(-0.1), most: limbs.metre(0.18) }),
      ]),
    ]),
  });
}

/** From a wide stance with the toes turned out the hands go down to the bar between the knees. */
function sumoDeadlift(): IStagedCase {
  const [grip, wide, turn]: readonly [number, number, number] = [0.44, 0.36, 42];
  const up = { hips: limbs.metres({ y: -0.045 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(grip, limbs.metre(0.82), limbs.metre(0.13))] } as const;
  const down = {
    hips: limbs.metres({ y: -0.46, z: -0.27 }), chest: limbs.metres({ z: -0.03 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(grip, weight.DISC, AHEAD), ...SIDES.map((side) => floorWay.raised(`${side}LowerLeg`, limbs.metres({ x: 0.33 * outOf(side), y: 0.47 })))],
  } as const;
  const wideFoot = (side: AutoMovieBodySide, span: Pick<IContact, "from" | "to" | "sets">): IContact => stanceWay.placed(side, { x: (wide - 0.09) * outOf(side), turn: turn * outOf(side) }, span);
  const stepping = (side: AutoMovieBodySide) => ({ hips: limbs.metres({ x: -0.06 * outOf(side), y: -0.02 }), arms: HANGING, feet: [footRaised(side, limbs.metres({ x: 0.12 * outOf(side), y: 0.05 }))] }) as const;
  return setCase("barbell-sumo-deadlift", {
    positions: [
      { name: "loads", arrives: 0.4, hips: limbs.metres({ x: 0.07 }), arms: HANGING }, { ...stepping("right"), name: "rightOut", arrives: 0.3 }, { name: "rightSet", arrives: 0.3, hips: limbs.metres({ x: -0.2, y: -0.03 }), arms: HANGING },
      { ...stepping("left"), hips: limbs.metres({ x: -0.2, y: -0.03 }), name: "leftOut", arrives: 0.4 }, { name: "wide", arrives: 0.3, hips: limbs.metres({ y: -0.045 }), arms: HANGING },
      { ...down, hands: onSides({ fingers: FINGERS.eased }), feet: down.feet.slice(1), name: "bends", arrives: 1.2 }, { ...down, name: "grips", arrives: 0.4 }, { ...up, name: "stands", arrives: 1.2 }, { ...up, name: "ready", arrives: 0.5 },
      ...TWICE.flatMap((n) => [{ ...down, name: `bottom${n}`, arrives: 1.4 }, { ...down, name: `held${n}`, arrives: 0.3 }, { ...up, name: `top${n}`, arrives: 1.2 }, { ...up, name: `rest${n}`, arrives: 0.5 }]),
    ],
    contacts: [
      ...FOOT_PARTS.flatMap((part) => [footing(`right${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`left${part}`, {}, { from: "begin", to: "rightSet", sets: null })]),
      wideFoot("right", { from: "rightSet", to: null, sets: null }), wideFoot("left", { from: "wide", to: null, sets: null }), ...SIDES.map((side) => weight.onBarbell(side, { from: "bends", to: null, sets: "wide" })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: "wide", to: "grips" }, { bodies: ["a", "bar"], from: "grips", to: null }],
    beside: () => [weight.barbell(grip, AHEAD)],
    also: [
      seen.apart("leftSole", "rightSole", ["set/wide", "set/rest2"], { least: limbs.leg(0.538), most: limbs.leg(0.967) }),
      ...TWICE.flatMap((n) => [
        seen.leans("hips", "neck", AXES.up, `set/top${n}`, { most: 15 }), seen.moved("hips", `set/bottom${n}`, `set/top${n}`, { least: limbs.leg(0.216) }, AXES.up),
        ...SIDES.flatMap((side) => [
          seen.past(`${side}LowerLeg`, `${side}Hand`, side === "left" ? AXES.left : { x: -1, y: 0, z: 0 }, `set/bottom${n}`, { least: limbs.arm(0.035) }), seen.bent(`${side}LowerArm`, `set/bottom${n}`, -2, 20), seen.bent(`${side}LowerLeg`, `set/top${n}`, -2, 20),
          seen.past(gripOf(side), onPart("ground", "top"), AXES.up, `set/bottom${n}`, { least: weight.DISC - 0.02, most: weight.DISC + 0.03 }),
        ]),
      ]),
    ],
  });
}

/** Dip and drive as in a push press, but the body goes down under the bar with one foot ahead and one behind, and then brings both together. */
function jerk(side: AutoMovieBodySide): IStagedCase {
  return lift(`barbell-jerk-${side}`, "shoulders", TWICE.flatMap((n) => [
    ...jerked(n, side), { ...OVER, name: `held${n}`, arrives: 0.5 }, { ...RACK, name: `bottom${n}`, arrives: 1.4 }, { ...RACK, name: `rest${n}`, arrives: 0.3 },
  ]), {
    // The weight stays over the feet except while they fly and step.
    feet: splitFeet(side), balanced: [{ bodies: ["a"], from: "begin", to: "grips" }, ...[["stands", "dip1"], ["landed1", "split1"], ["top1", "dip2"], ["landed2", "split2"], ["top2", "rest2"]].map(([from, to]) => ({ bodies: ["a", "bar"] as const, from: from!, to: to! }))], also: TWICE.flatMap((n) => splitSeen(n, side)),
  });
}

/** The bar goes from the ground to the shoulders in one pull, over the head in a jerk, and back down to the ground. */
function cleanAndJerk(): IStagedCase {
  const side: AutoMovieBodySide = "right";
  const caught = { ...SQUAT, hips: limbs.metres({ y: -0.32, z: -0.22 }), chest: limbs.metres({ z: -0.07 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(1.02), limbs.metre(0.17))] } as const;
  return lift("barbell-clean-and-jerk", null, TWICE.flatMap((n) => [
    { ...FLOOR, name: `pulls${n}`, arrives: 0.3 }, { hips: limbs.metres({ y: -0.25, z: -0.27 }), chest: limbs.metres({ z: 0.01 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(0.5), limbs.metre(0.11))], name: `knees${n}`, arrives: 0.5 },
    { hips: limbs.metres({ y: -0.08, z: -0.04 }), chest: limbs.metres({ z: 0.02 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(0.84), limbs.metre(0.13))], name: `power${n}`, arrives: 0.25 },
    { hips: limbs.metres({ y: 0.05, z: 0.03 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(1.1), limbs.metre(0.16))], name: `extended${n}`, arrives: 0.15 }, { ...caught, name: `caught${n}`, arrives: 0.35 }, { ...RACK, name: `racked${n}`, arrives: 0.8 }, { ...RACK, name: `breathes${n}`, arrives: 1 },
    ...jerked(n, side), { ...OVER, name: `held${n}`, arrives: 0.5 }, { ...RACK, name: `returned${n}`, arrives: 0.6 }, { ...HANG, name: `lowered${n}`, arrives: 0.6 }, { ...FLOOR, name: `bottom${n}`, arrives: 0.8 },
  ]), {
    // Both feet leave the ground for a moment as the body goes down under the bar.
    feet: splitFeet(side, TWICE.map((n) => [`extended${n}`, `caught${n}`, `power${n}`])), balanced: [],
    also: TWICE.flatMap((n) => [
      ...splitSeen(n, side), ...onShoulders(`set/caught${n}`), ...onShoulders(`set/returned${n}`), ...SIDES.map((hand) => seen.past(gripOf(hand), onPart("ground", "top"), AXES.up, `set/bottom${n}`, { least: weight.DISC - 0.02, most: weight.DISC + 0.03 })),
      seen.bent(`${side}LowerLeg`, `set/caught${n}`, 50, 110),
    ]),
  });
}

/** Dip, drive and press. */
function pressed(n: number, dips: number): readonly IPosition[] {
  return [
    { ...RACK, hips: limbs.metres({ y: -dips, z: -0.02 }), feet: [weight.barAt(GRIP, limbs.metre(SHOULDERS - dips), limbs.metre(0.16))], name: `dip${n}`, arrives: 0.4 }, { ...RACK, hips: limbs.metres({ y: 0.01 }), feet: [weight.barAt(GRIP, limbs.metre(SHOULDERS + 0.03), limbs.metre(0.15))], name: `drive${n}`, arrives: 0.25 },
    { ...OVER, name: `top${n}`, arrives: 0.55 },
  ];
}

/** Dip, drive, the landing with the feet apart, and both steps in, the front foot first. */
function jerked(n: number, lead: AutoMovieBodySide): readonly IPosition[] {
  const [dip, drive] = pressed(n, 0.17) as [IPosition, IPosition];
  const under = (y: number, z: number) => ({ hips: limbs.metres({ y, z }), arms: REACHED, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(OVERHEAD + y), limbs.metre(z + 0.01))] });
  const steps = ({ feet, ...pose }: ReturnType<typeof under>, side: AutoMovieBodySide, z: number) => ({ ...pose, feet: [...feet, footRaised(side, limbs.metres({ y: 0.06, z }))] });
  return [
    dip, drive, { ...under(-0.16, -0.02), name: `landed${n}`, arrives: 0.3, sets: `drive${n}` }, { ...under(-0.16, -0.02), name: `split${n}`, arrives: 0.4 },
    { ...steps(under(-0.13, -0.14), lead, FRONT / 2), name: `back${n}`, arrives: 0.3 }, { ...under(-0.1, -0.12), name: `backed${n}`, arrives: 0.3 }, { ...steps(under(-0.03, -0.02), otherOf(lead), REAR / 2), name: `in${n}`, arrives: 0.3 },
    { ...OVER, name: `top${n}`, arrives: 0.3 },
  ];
}

/**
 * The feet of two jerks.
 *
 * @param hops Further times in which both feet are off the ground: since when, until when, and since when the heels are up.
 */
function splitFeet(lead: AutoMovieBodySide, hops: readonly (readonly [leaves: string, comes: string, heels: string])[] = []): readonly IContact[] {
  return SIDES.flatMap((side) => {
    const ahead: boolean = side === lead;
    let from: string = "begin";
    const parts: IContact[] = [];
    const stood = (heels: string | null, toes: string | null): void => {
      parts.push(footing(`${side}Heel`, {}, { from, to: heels, sets: null }), footing(`${side}ToePads`, {}, { from, to: toes, sets: null }));
    };
    for (const n of TWICE) {
      const hop = hops[n - 1];
      if (hop !== undefined) {
        stood(hop[2], hop[0]);
        from = hop[1];
      }
      stood(`drive${n}`, `drive${n}`);
      if (ahead) parts.push(...FOOT_PARTS.map((part) => footing(`${side}${part}`, { z: FRONT }, { from: `landed${n}`, to: `split${n}`, sets: null })));
      else parts.push(floorWay.tucked(side, REAR, { from: `landed${n}`, to: `backed${n}`, sets: null }));
      from = ahead ? `backed${n}` : `top${n}`;
    }
    stood(null, null);
    return parts;
  });
}

function splitSeen(n: number, lead: AutoMovieBodySide): NonNullable<setCase.ISet["also"]> {
  const rear: AutoMovieBodySide = otherOf(lead);
  return [
    ...onShoulders(`set/dip${n}`), ...overhead(`set/split${n}`), ...overhead(`set/top${n}`), seen.past(`${lead}Sole`, `${rear}Sole`, AXES.ahead, `set/split${n}`, { least: limbs.leg(0.431) }), seen.past(`${lead}Sole`, `${rear}Sole`, AXES.ahead, `set/top${n}`, { least: limbs.leg(-0.064), most: limbs.leg(0.064) }),
    seen.bent(`${lead}LowerLeg`, `set/split${n}`, 45, 100), seen.bent(`${rear}LowerLeg`, `set/split${n}`, 10, 70), seen.leans("hips", "neck", AXES.up, `set/split${n}`, { most: 18 }),
  ];
}

/** The bar lies on the front of the shoulders, with the elbows ahead of them. */
function onShoulders(when: string): NonNullable<setCase.ISet["also"]> {
  return SIDES.flatMap((side) => [seen.past(gripOf(side), `${side}UpperArm`, AXES.up, when, { least: limbs.metre(-0.18), most: limbs.metre(0.15) }), seen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.ahead, when, { least: limbs.arm(0.087) })]);
}

/** The bar is over the head on straight arms. */
function overhead(when: string): NonNullable<setCase.ISet["also"]> {
  return SIDES.flatMap((side) => [seen.past(gripOf(side), "crown", AXES.up, when, { least: limbs.metre(0.1) }), seen.bent(`${side}LowerArm`, when, -2, 25)]);
}

/** The hips are about as low as the knees. */
function squatted(when: string): NonNullable<setCase.ISet["also"]> {
  return SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}LowerLeg`, AXES.up, when, { least: limbs.leg(-0.322), most: limbs.leg(0.064) }));
}

function gripOf(side: AutoMovieBodySide): seen.IPart {
  return onPart("bar", side === "left" ? "gripLeft" : "gripRight");
}

const TWICE: readonly number[] = [1, 2];

/** Metres by which the feet of a jerk land ahead and behind. */
const FRONT: number = 0.35;
const REAR: number = -0.5;

const { STANDS, GRIP, AHEAD, SHOULDERS, OVERHEAD, REACHED, GRIPPED, FLOOR, HANG, RACK, OVER, SQUAT } = lift;
