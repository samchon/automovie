import type { IAutoMovieMotionHumanPreparedCompression } from "@automovie/interface";

import type { IHumanCompressionTrackKeys } from "./IHumanCompressionTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/*
 * The trunk's compression as a track, from its keys or from a live contact.
 */
export function prepareHumanCompressionTrack(
  keys: IHumanCompressionTrackKeys,
): IAutoMovieMotionHumanPreparedCompression {
  return {
    type: "compression",
    ...prepareHumanTrackBase(keys),
    ...(keys.input === undefined ? {} : { input: keys.input }),
    bone: keys.bone,
    point: keys.point,
    inward: keys.inward,
    depth: prepareHumanCurve({ type: "scalar", keys: keys.depth }),
  };
}
