import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IArm } from "../../../internal/whole-body/IArm";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { armBends } from "../../../internal/whole-body/armBends";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";

/** Arms of the person `a` that swing through values of their joints, each after so many seconds since the one before. */
export function armWaves(id: string, from: IAutoMovieInstantReference, waves: readonly (readonly [arm: IArm, seconds: number])[], sides: readonly AutoMovieBodySide[] = SIDES): IAutoMovieStagingGroup {
  const [first, ...others] = waves.map(([arm, arrives]): AutoMovieMotionGesture.IStroke => ({ arrives, lasts: 0, places: [], shakes: [], shape: sides.flatMap((side) => armBends({ body: "a", side }, arm)) }));
  return AutoMovieMotionGesture.gesture({ id, location: here(), from, strokes: [first!, ...others], aims: [], returns: [], stance: UNSTATED });
}
