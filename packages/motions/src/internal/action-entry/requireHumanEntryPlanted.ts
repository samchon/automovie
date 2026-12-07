import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require every selected foot to bear at entry. */
export function requireHumanEntryPlanted(
  context: IAutoMovieMotionHumanActionContext,
  sides: readonly AutoMovieHumanSide[] = ["left", "right"],
): void {
  const off: AutoMovieHumanSide[] = sides.filter(
    (side: AutoMovieHumanSide): boolean =>
      side === "left"
        ? !context.entry.feet.left.planted
        : !context.entry.feet.right.planted,
  );
  if (off.length === 0) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: off,
    feasible: {
      kind: "alternatives",
      values: [`${sides.join(" and ")} planted`],
    },
    reason: `the ${off.join(" and ")} foot bears nothing as the act starts`,
    fix: `plant the ${off.join(" and ")} foot before the act`,
  });
}
