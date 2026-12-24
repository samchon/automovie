import type { AutoMovieHumanSide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IStagedCase } from "./IStagedCase";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { limbs } from "./limbs";
import { setCase } from "./setCase";

/**
 * The person `a` stands, goes down over both feet, stays there, comes up again and stands, while
 * the hands do what further acts say: the act `set` with the moments `stood`, `low`, `kept`,
 * `risen` and `ended`.
 */
export function bendCase(name: string, { stands = 0.1, lowers, stays, rises, after = 0.3, low, flat = true }: bendCase.IBend, more: Omit<goesOn.IMore, "seconds">): IStagedCase {
  const upright = { hips: {}, arms: HANGING, hands: FREE } as const;
  const down = { hands: FREE, ...low } as const;
  return goesOn(name, setCase(name, {
    positions: [
      { ...upright, name: "stood", arrives: stands }, { ...down, name: "low", arrives: lowers }, { ...down, name: "kept", arrives: stays },
      { ...upright, name: "risen", arrives: rises }, { ...upright, name: "ended", arrives: after },
    ],
    contacts: SIDES.flatMap((side): AutoMovieMotionPassage.ICourse["contacts"] => [
      footing(`${side}ToePads`, {}, { from: "begin", to: null, sets: null }),
      // The ankle of a deep crouch asks for heels that come up.
      ...(flat ? [footing(`${side}Heel`, {}, { from: "begin", to: null, sets: null })] : [
        footing(`${side}Heel`, {}, { from: "begin", to: "stood", sets: null }), footing(`${side}Heel`, {}, { from: "risen", to: null, sets: "kept" }),
      ]),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
  }), { seconds: 0, ...more });
}
export namespace bendCase {
  /** How the body goes down, and in how many seconds. */
  export interface IBend {
    /** Seconds of standing before it. */
    readonly stands?: number;
    readonly lowers: number;
    readonly stays: number;
    readonly rises: number;

    /** Seconds of standing after it. */
    readonly after?: number;

    /** The body at its lowest. */
    readonly low: Omit<setCase.IPosition, "name" | "arrives">;

    /** Whether the heels stay down. They do when absent. */
    readonly flat?: boolean;
  }

  /** Straight knees and a trunk that leans far over them. */
  export const STOOP: IBend["low"] = { hips: limbs.legs({ y: -0.02, z: -0.13 }), chest: limbs.legs({ z: 0.15 }), arms: [0, 5] };

  /** Knees and hips half bent, on flat feet. */
  export const HALF: IBend["low"] = { hips: limbs.legs({ y: -0.3, z: -0.27 }), chest: limbs.legs({ z: 0.02 }), arms: [0, 5] };

  /** The hips as low as the knees, on the balls of the feet. */
  export const CROUCH: IBend["low"] = { hips: limbs.legs({ y: -0.49, z: -0.05 }), chest: limbs.legs({ z: 0.16 }), arms: [0, 5] };
}

const HANGING = [0, 5] as const;

/** Further acts lead both hands. */
const FREE: NonNullable<setCase.IPosition["hands"]> = { left: {}, right: {} };
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
