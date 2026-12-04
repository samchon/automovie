import type { IAutoMovieMotionHumanPreparedRoot } from "@automovie/interface";

import type { IHumanRootTrackKeys } from "../../internal/prepared-tracks/IHumanRootTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "../../internal/prepared-tracks/prepareHumanTrackBase";

/*
 * The body's place and rotation as a root track, from their keys in the world
 * or in a live input's frame.
 */
export function prepareHumanRootTrack(
  keys: IHumanRootTrackKeys,
): IAutoMovieMotionHumanPreparedRoot {
  return {
    type: "root",
    ...prepareHumanTrackBase(keys),
    ...(keys.input === undefined ? {} : { input: keys.input }),
    ...(keys.blend === undefined ? {} : { blend: keys.blend }),
    position: prepareHumanCurve(
      { type: "vector", keys: keys.position },
      keys.input === undefined && keys.blend !== "add",
    ),
    rotation: prepareHumanCurve({ type: "rotation", keys: keys.rotation }),
  };
}
