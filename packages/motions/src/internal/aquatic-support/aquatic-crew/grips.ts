import type { IAutoMovieMotionHumanContactWindow, AutoMovieHumanSide } from "@automovie/interface";

import type { IHull as IAquaticCrewHull } from "./IHull";
import type { Context as AquaticPostureContext } from "../aquatic-posture/Context";

/**
 * Hold articulated sockets without taking ownership of the entire hull.
 */
export function grips(
  hull: Pick<IAquaticCrewHull, "id">,
  params: AquaticPostureContext["params"],
): IAutoMovieMotionHumanContactWindow[] {
  return (["left", "right"] as const)
    .filter(
      (side: AutoMovieHumanSide): boolean =>
        (side === "left" ? params.leftGrip : params.rightGrip) !== undefined,
    )
    .map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Hand`,
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: hull.id, carries: false },
      }),
    );
}
