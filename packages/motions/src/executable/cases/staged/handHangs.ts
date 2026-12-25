import type { AutoMovieBodySide } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { outOf } from "../../../internal/whole-body/outOf";

/** The palm of the person `a` comes beside the own hip, wherever they have gone to. After an act on the spot `goesHome` says it. */
export function handHangs(side: AutoMovieBodySide, arrives: number = 0.5): AutoMovieMotionReach.IThrough.IPlace {
  return { end: onPart("a", `${side}Palm`), target: shifted(onPart("a"), { x: 0.28 * outOf(side), y: -0.05, z: 0.08 }), arrives, stance: UNSTATED };
}
