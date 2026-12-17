import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";

/**
 * The middle of an opening's clear passage at its foot, when a passage fits
 * through it.
 *
 * Ported from `passageLanding` of automovie `aae68a6b2c`
 * (`building-construction`).
 *
 * @param passage The passage.
 * @param end Which of its ends lies at the opening.
 * @param left The opening's `clear/left` in the world.
 * @param right Its `clear/right`.
 * @param head Its `clear/head`.
 * @param report Takes the findings.
 */
export function landPassage(
  passage: IAutoMovieEnvironmentPassage,
  end: "from" | "to",
  left: IAutoMovieTransform,
  right: IAutoMovieTransform,
  head: IAutoMovieTransform,
  report: (finding: IEnvironmentFinding) => void,
): IAutoMovieTransform | undefined {
  const a: IAutoMovieVector3 = left.translation;
  const b: IAutoMovieVector3 = right.translation;
  let fits: boolean = true;
  for (const [axis, asked, clear] of [
    ["width", passage.width, Math.hypot(b.x - a.x, b.z - a.z)],
    ["headroom", passage.headroom ?? 0, head.translation.y - a.y],
  ] as const) {
    if (asked <= clear + ENVIRONMENT_TOUCH) continue;
    fits = false;
    report({
      kind: "site",
      axis,
      value: asked,
      reason: `the opening "${passage[end]}" leaves ${clear} m clear`,
      fix: "ask for less or make the opening larger",
      feasible: { kind: "range", minimum: 0, maximum: clear, unit: "m" },
    });
  }
  if (!fits) return undefined;
  return {
    ...left,
    translation: {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      z: (a.z + b.z) / 2,
    },
  };
}
