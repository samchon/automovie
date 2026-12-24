import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";

/** Bends of the digits of one hand of the person `a`. A digit that is not named is left open. */
export function fingerBends(side: AutoMovieHumanSide, fingers: fingerBends.IFingers): readonly IAutoMovieMotionBend[] {
  return Object.entries(fingers).flatMap(([digit, [base, middle, end, spread]]) => {
    const [first, second] = digit === "Thumb" ? ["Metacarpal", "Proximal"] : ["Proximal", "Intermediate"];
    const bend = (joint: string, axis: string, value: number): IAutoMovieMotionBend =>
      ({ coordinate: { body: "a", of: `${side}${digit}${joint}`, axis }, value, spread: 3 });
    return [
      bend(first!, "flexion", base), bend(second!, "flexion", middle), bend("Distal", "flexion", end),
      ...(spread === undefined ? [] : [bend(first!, "abduction", spread)]),
    ];
  });
}
export namespace fingerBends {
  /** Degrees of the three joints from the hand to the tip, and the spread of the first one. */
  export type IDigit = readonly [base: number, middle: number, end: number, spread?: number];

  /** The digits by their names. */
  export type IFingers = Readonly<Partial<Record<"Thumb" | "Index" | "Middle" | "Ring" | "Little", IDigit>>>;
}
