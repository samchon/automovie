import { at as moment } from "../../../internal/statement/at";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import type { IStagedCase } from "./IStagedCase";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { weightHeld as weight } from "./weightHeld";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** Bends down to a barbell, grips it, stands up with it, takes it to where an exercise begins, and does the exercise. */
export function barLift(name: string, begins: barLift.Begin, moves: readonly setCase.IPosition[], { also, feet = barLift.STANDS, balanced, grip = barLift.GRIP, turn, shaft }: barLift.ILift): IStagedCase {
  const { FLOOR, HANG, RACK, OVER, AHEAD, GRIPPED } = barLift;
  const at = (y: number, z: number) => ({ feet: [weight.barAt(grip, limbs.metre(y), limbs.metre(z))] });
  const onGround = { feet: [weight.barAt(grip, weight.DISC, AHEAD)] };
  return setCase(name, {
    positions: [
      { ...FLOOR, hands: onSides({ fingers: FINGERS.eased }), feet: [], name: "bends", arrives: 1.1 }, { ...FLOOR, ...onGround, name: "grips", arrives: 0.4 },
      ...(begins === null ? [] : [{ ...HANG, ...at(0.86, 0.14), name: "stands", arrives: 1.1 }]),
      ...(begins === null || begins === "thighs" ? [] : [{ hips: limbs.metres({ y: 0.03, z: 0.02 }), arms: HANGING, hands: GRIPPED, ...at(1.15, 0.18), name: "shrugs", arrives: 0.4 }, { ...RACK, ...at(barLift.SHOULDERS, 0.15), name: "racked", arrives: 0.4 }]),
      ...(begins === "shoulders" ? [{ ...RACK, ...at(barLift.SHOULDERS, 0.15), name: "ready", arrives: 0.6 }] : []),
      ...(begins === "overhead" || begins === "back" ? [{ ...OVER, ...at(barLift.OVERHEAD, 0.01), name: "raised", arrives: 0.8 }] : []),
      ...(begins === "back" ? [{ hips: {}, arms: HANGING, hands: GRIPPED, name: "shouldered", arrives: 0.8 }] : []),
      ...moves,
    ],
    contacts: [...feet, ...SIDES.map((side) => weight.onBarbell(side, { from: "bends", to: null, sets: "still" }, turn, shaft))],
    balanced: balanced ?? [{ bodies: ["a"], from: "begin", to: "grips" }, { bodies: ["a", "bar"], from: "grips", to: null }],
    beside: () => [weight.barbell(grip, AHEAD, undefined, undefined, shaft)],
    also: begins === "back" ? [weight.onSkin("yoke", grip, moment("set/raised"), moment("set/shouldered"), null, shaft), ...also] : also,
  });
}
export namespace barLift {
  /** Where the bar is as the exercise begins: on the front of the shoulders, before the thighs, over the head, behind the neck, or still on the ground. */
  export type Begin = "shoulders" | "thighs" | "overhead" | "back" | null;

  /** What an exercise states beside its positions. */
  export interface ILift {
    /** What is seen of it. */
    readonly also: NonNullable<setCase.ISet["also"]>;

    /** The feet. Both stay where they are when absent. */
    readonly feet?: readonly IContact[];

    /** When the weight stays over the feet. All the time when absent. */
    readonly balanced?: setCase.ISet["balanced"];

    /** Metres between both hands. */
    readonly grip?: number;

    /** Degrees by which the hands are turned on the bar, 180 for the palms ahead. */
    readonly turn?: number;

    /** Metres across the bar. That of the men's bar when absent. */
    readonly shaft?: number;
  }

  /** Both feet stay. */
  export const STANDS: readonly IContact[] = SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })));

  /** Metres between both hands, ahead to the bar on the ground, and up to the bar on the shoulders and over the head. */
  export const GRIP: number = 0.6;
  export const AHEAD: number = 0.12;
  export const SHOULDERS: number = 1.4;
  export const OVERHEAD: number = 2.02;

  /** Metres up and ahead to about where a bar lies on the upper back of a body that stands. */
  export const YOKE = [1.41, -0.11] as const;

  export const REACHED = [175, 5] as const;
  export const GRIPPED = onSides({ fingers: FINGERS.gripped });

  /** The body bent down to the bar with a long back, upright with the bar at the thighs, on the shoulders and over the head. */
  export const FLOOR = { hips: limbs.metres({ y: -0.38, z: -0.33 }), chest: limbs.metres({ z: -0.07 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, weight.DISC, AHEAD)] } as const;
  export const HANG = { hips: {}, arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(0.86), limbs.metre(0.14))] } as const;
  export const RACK = { hips: {}, chest: limbs.metres({ z: -0.02 }), arms: HANGING, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(SHOULDERS), limbs.metre(0.15))] } as const;
  export const OVER = { hips: {}, arms: REACHED, hands: GRIPPED, feet: [weight.barAt(GRIP, limbs.metre(OVERHEAD), limbs.metre(0.01))] } as const;

  /** Down until the hips are at the height of the knees. */
  export const SQUAT = { hips: limbs.metres({ y: -0.47, z: -0.31 }), chest: limbs.metres({ z: -0.12 }) } as const;
}
