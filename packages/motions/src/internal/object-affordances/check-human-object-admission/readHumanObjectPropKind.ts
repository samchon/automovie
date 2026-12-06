import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

/**
 * What a prop is to a hand: a fixture when declared fixed, a ball when it is
 * one sphere, and portable otherwise.
 */
export function readHumanObjectPropKind(
  prop: IAutoMovieMotionHumanProp,
): "ball" | "portable" | "fixture" {
  if (prop.fixed === true) return "fixture";
  return prop.shapes?.length === 1 && prop.shapes[0]!.kind === "sphere"
    ? "ball"
    : "portable";
}
