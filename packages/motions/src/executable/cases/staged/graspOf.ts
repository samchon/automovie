import type { AutoMovieHumanSide, IAutoMovieCoordinateReference } from "@automovie/interface";

import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import type { FINGERS } from "./FINGERS";
import { digitBends } from "./digitBends";

/**
 * Digits of a hand that close on a body until each segment touches it, and open again when the
 * hold ends.
 */
export function graspOf({ person = "a", side = "right", on, digits = DIGITS, open = "cupped" }: graspOf.IHand): AutoMovieMotionClosing.IGrasp {
  const [first, ...others] = digits.flatMap((digit): readonly AutoMovieMotionClosing.IClose.IMember[] => {
    const bend = (joint: string): IAutoMovieCoordinateReference => ({ body: person, of: `${side}${digit}${joint}`, axis: "flexion" });
    const [base, middle] = digit === "Thumb" ? (["Metacarpal", "Proximal"] as const) : (["Proximal", "Intermediate"] as const);
    const member = (segment: string, by: AutoMovieMotionClosing.IClose.IMember["by"]): AutoMovieMotionClosing.IClose.IMember =>
      ({ solid: { body: person, part: `${side}${digit}${segment}` }, by, later: 0, spread: 0.015 });
    return [member(middle, [bend(base), bend(middle)]), member("Distal", [bend("Distal")])];
  });
  const bends = digitBends(person, side, open);
  return { on: { bodies: [on] }, opens: bends, members: [first!, ...others], depth: 0.002, parts: { bends, begins: 0.15, solid: 0.05 } };
}
export namespace graspOf {
  /** Which hand closes on what. */
  export interface IHand {
    /** The person `a` when absent. */
    readonly person?: string;

    /** The right hand when absent. */
    readonly side?: AutoMovieHumanSide;

    /** The body that is grasped. */
    readonly on: string;

    /**
     * The digits that close. All five when absent.
     *
     * @minItems 1
     */
    readonly digits?: readonly (typeof DIGITS)[number][];

    /** Shape of the hand before it closes and after it has let go. Wide enough for a bottle when absent. */
    readonly open?: keyof typeof FINGERS;
  }
}

const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
