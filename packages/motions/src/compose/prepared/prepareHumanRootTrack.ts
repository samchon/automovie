import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedRoot } from "@automovie/interface";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/*
 * The body's place and rotation as a root track, from their keys in the world
 * or in a live input's frame.
 */
export function prepareHumanRootTrack(
  keys: prepareHumanRootTrack.IKeys,
): IAutoMovieMotionHumanPreparedRoot {
  return {
    type: "root",
    ...prepareHumanTrackBase(keys),
    ...(keys.input === undefined ? {} : { input: keys.input }),
    ...(keys.blend === undefined ? {} : { blend: keys.blend }),
    position: prepareHumanCurve({ type: "vector", keys: keys.position }),
    rotation: prepareHumanCurve({ type: "rotation", keys: keys.rotation }),
  };
}
export namespace prepareHumanRootTrack {
  /* The root's keys. */
  export interface IKeys extends IHumanTrackKeys {
    /* The live input whose frame the keys are in; the world when absent. */
    input?: string;

    /* Whether they place the body or move it from beneath; placed when absent. */
    blend?: "replace" | "add";

    /* The place's keys, metres. */
    position: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];

    /* The rotation's keys. */
    rotation: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[];
  }
}
