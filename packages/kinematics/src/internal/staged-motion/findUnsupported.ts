import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { stagedFinding } from "./stagedFinding";

/**
 * What a motion holds that is neither tested nor played yet.
 *
 * @todo Test and play the stored states of loose parts and curves that repeat. Until
 *   then a motion with either is refused as a whole, and nothing of it is taken for
 *   right.
 */
export function findUnsupported(
  motion: IAutoMovieStagedMotion,
  producer: string,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const refuse = (segments: readonly (string | number)[], what: string) => stagedFinding(producer, {
    kind: "unsupported", segments, value: null,
    expected: "Curves that pass once and bodies of links and joints",
    reason: `${what} cannot be read yet.`,
    fix: "Leave it out of the staging, or wait for a version that has it.",
  });
  return [
    ...motion.curves.flatMap((curve, index) => (curve.repeats ? [refuse(["curves", index, "repeats"], "A curve that repeats")] : [])),
    ...motion.bodies.flatMap((body, index) =>
      body.loose.length || body.rig.rig.loose?.some((part) => part.type !== "joints")
        ? [refuse(["bodies", index, "loose"], `A loose part of the body ${body.id}`)]
        : []),
  ];
}