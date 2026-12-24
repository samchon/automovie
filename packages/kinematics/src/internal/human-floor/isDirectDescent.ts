import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * Whether a standing body goes straight down onto its seat, or forward through
 * both hands, without a contact of its own on the way. `prepareLieDown` leads
 * these descents. Every other route goes from rest to rest by `prepareFloorRoute`.
 */
export function isDirectDescent(
  entryBase: Reader.IAction["entryBase"], { route }: Extract<IHumanAction.Part, { type: "lieDown" }>["props"],
): boolean {
  if (
    entryBase !== "standing" ||
    route.some((stage) => stage.touches || (stage.posture === "kneel" && stage.lead))
  )
    return false;
  const [first, second, third] = route.map(({ posture }) => posture);
  if (route.length === 2) return first === "sit" &&
    (second === "supine" ||
      second === "sitLong" ||
      second === "sitCrossed" ||
      second === "sitSide");
  return route.length === 3 && (
    (first === "sit" &&
      second === "supine" &&
      (third === "lateralLeft" ||
      third === "lateralRight")) ||
    (first === "kneel" && second === "quadruped" && third === "prone"));
}
