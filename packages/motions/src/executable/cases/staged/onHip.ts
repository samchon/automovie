import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { outOf } from "../../../internal/whole-body/outOf";

/**
 * A palm of the person `a` on the hip of its own side, as one of the `meets` of a stroke.
 *
 * @param thumbs Where the thumb points. The fingers point the other way and a little down.
 */
export function onHip(side: AutoMovieHumanSide, thumbs: "back" | "ahead" = "back"): readonly [end: string, target: IAutoMovieFrameReference, hold: IAutoMovieDirections] {
  // The hip looks to its side with its +Z up, so its +X points ahead on the left and back on the right.
  const degrees: number = 105 * outOf(side) * (thumbs === "back" ? 1 : -1);
  return [`${side}Palm`, facing(shifted(onPart("a", `${side}Hip`), undefined, turnedBy("y", degrees))), LAID];
}

const LAID: IAutoMovieDirections = { turnX: bounded(45), turnY: bounded(30), turnZ: bounded(45) };
