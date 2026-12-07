import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a hand clasped on its own bearer, or on another bearer when there is
 * none, and a hand gripping its own wrist.
 */
export function clasps(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  own: "bearer" | "second",
  paired: boolean,
  axis: string,
): void {
  key.holds.forEach(
    (
      hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
      i: number,
    ): void => {
      if (hold === null) return;
      if (hold.grips.type === "own") {
        const wrist: AutoMovieHumanoidRegion =
          i === 0 ? "wristLeft" : "wristRight";
        if (hold.grips.region === wrist)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `${axis}.holds[${i}].grips.region`,
            value: hold.grips.region,
            feasible: {
              kind: "alternatives",
              values: [i === 0 ? "wristRight" : "wristLeft"],
            },
            reason: `the ${i === 0 ? "left" : "right"} hand would grip its own wrist`,
            fix: "grip the other arm's wrist or forearm",
          });
        return;
      }
      if (hold.grips.type !== "bearer") return;
      if (paired && hold.grips.role !== own) return;
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${axis}.holds[${i}].grips`,
        value: hold.grips,
        feasible: paired
          ? {
              kind: "alternatives",
              values: [own === "bearer" ? "second" : "bearer"],
            }
          : null,
        reason: paired
          ? `the ${own}'s hand would clasp the ${own}'s own ${hold.grips.region}`
          : `a hand clasps another bearer's ${hold.grips.region}, but no second bearer is named`,
        fix: paired
          ? "clasp a region of the other bearer"
          : "name a second helper, or hold a region of the borne body",
      });
    },
  );
}
