import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { collectHumanGrips } from "../../prop-custody/collectHumanGrips";
import type { IHandback as IHumanPropSweepHandback } from "../human-prop-sweep/IHandback";

/**
 * The handback launcher's hands its fit owns at the launch: the hands that
 * touch the prop and the hands that hold a prop then (the instrument that
 * strikes), each side once.
 */
export function handbackSides(
  self: IHumanPerformanceState,
  handback: IHumanPropSweepHandback,
): AutoMovieHumanSide[] {
  const sides: AutoMovieHumanSide[] = [...handback.hands];
  for (const { prop, grips } of self.props)
    for (const grip of grips ??
      collectHumanGrips(self, prop.subject, prop))
      if (
        grip.subject === handback.subject &&
        grip.bone === undefined &&
        grip.mount === undefined &&
        grip.start <= handback.time &&
        grip.end >= handback.time - 1e-6
      )
        sides.push(grip.side);
  const left: number = sides.indexOf("left");
  const right: number = sides.indexOf("right");
  return left < 0 || right < 0
    ? sides.slice(0, 1)
    : left < right
      ? ["left", "right"]
      : ["right", "left"];
}
