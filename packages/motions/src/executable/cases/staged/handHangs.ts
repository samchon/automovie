import type { AutoMovieHumanSide } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/test/staging/onPart";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/** The palm of the person `a` comes beside the own hip, wherever they have gone to. After an act on the spot `goesHome` says it. */
export function handHangs(side: AutoMovieHumanSide, arrives: number = 0.5): AutoMovieMotionReach.IThrough.IPlace {
  return { end: onPart("a", `${side}Palm`), target: shifted(onPart("a"), { x: side === "left" ? 0.28 : -0.28, y: -0.05, z: 0.08 }), arrives, stance: UNSTATED };
}
