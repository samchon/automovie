import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanNailWindow,
} from "@automovie/interface";

import { humanFootGeometrySided } from "../../foot/foot-geometry/humanFootGeometrySided";
import { humanFootToeAxes } from "./humanFootToeAxes";

/**
 * A toe's nail plate on its chain: the chain's station is the length back
 * from the cap, and the plate lies on the section's dorsal side, its `up`.
 *
 * @param t The toe's span.
 * @param name The toe chain's name for the side.
 * @param sign 1 for the left side, -1 for the right.
 */
export function humanFootToeChainNail(
  t: IAutoMovieHumanFootToeSpan.IToe,
  name: string,
  sign: 1 | -1,
  up: AutoMovieVector3Tuple = humanFootToeAxes(t)[0],
): IAutoMovieHumanNailWindow {
  return {
    chain: name,
    root: t.cap - t.nail.root,
    edge: Math.max(0, t.cap - t.nail.edge),
    width: t.nail.width,
    dorsal: humanFootGeometrySided(up, sign),
  };
}
