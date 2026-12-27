import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
} from "@automovie/interface";
import type {
  AutoMovieMotionClosing,
  IAutoMovieMotionBend,
} from "@automovie/motions";

/**
 * Digits of a hand that close on a thing until each segment touches it, and open
 * again as the hold ends.
 *
 * Only the open hand is stated. Where the digits come to lie follows from the
 * thing. The numbers are chosen, not measured.
 */
export function grasps(
  person: string,
  side: AutoMovieBodySide,
  thing: string,
  digits: readonly [IDigit, ...IDigit[]],
): AutoMovieMotionClosing.IGrasp {
  const jointOf = (digit: IDigit, joint: string) => ({
    body: person,
    of: `${side}${digit}${joint}`,
    axis: "flexion",
  });
  const [open, ...others] = digits.flatMap((digit): IAutoMovieMotionBend[] =>
    jointsOf(digit).map((joint, index) => ({
      coordinate: jointOf(digit, joint),
      // Degrees of a hand that is loosely curled, as before it takes a small thing.
      value: (digit === "Thumb" ? [10, 15, 15] : [20, 30, 20])[index]!,
      spread: 3,
    })),
  );
  const [member, ...members] = digits.flatMap(
    (digit): AutoMovieMotionClosing.IClose.IMember[] => {
      const [base, middle, end] = jointsOf(digit);
      const segment = (joint: string) => ({
        solid: { body: person, part: `${side}${digit}${joint}` },
        // All digits close together, and one counts as closed within a finger's thickness.
        later: 0,
        spread: 0.015,
      });
      return [
        {
          ...segment(middle),
          by: [jointOf(digit, base), jointOf(digit, middle)],
        },
        { ...segment(end), by: [jointOf(digit, end)] },
      ];
    },
  );
  const bends = [open!, ...others] as const;
  return {
    on: { bodies: [thing] },
    opens: bends,
    members: [member!, ...members],
    // Metres by which the flesh gives.
    depth: 0.002,
    // The digits begin to open a little before the hold ends, and still touch just after it.
    parts: { bends, begins: 0.15, solid: 0.05 },
  };
}

export type IDigit = "Thumb" | "Index" | "Middle" | "Ring" | "Little";

/** A hand that leads a thing and gives a little. The degrees here and below are chosen, not measured. */
export const FIRM: IAutoMovieDirections = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0 },
  turnX: { type: "bounded", least: -15, most: 15 },
  turnY: { type: "bounded", least: -15, most: 15 },
  turnZ: { type: "bounded", least: -15, most: 15 },
};

/** Skin on skin: it stays on its place, tilts and may turn about its normal. */
export const LAID: IAutoMovieDirections = {
  ...FIRM,
  turnX: { type: "bounded", least: -40, most: 40 },
  turnY: { type: "open" },
  turnZ: { type: "bounded", least: -40, most: 40 },
};

/** The three joints from the hand to the tip. */
function jointsOf(digit: IDigit): readonly [string, string, string] {
  return digit === "Thumb"
    ? ["Metacarpal", "Proximal", "Distal"]
    : ["Proximal", "Intermediate", "Distal"];
}
