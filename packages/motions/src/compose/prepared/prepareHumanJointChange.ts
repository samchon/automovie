import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

/*
 * A change's differences of one joint, where any key has one.
 */
export function prepareHumanJointChange(
  keys: readonly IHumanChangeKey[],
  bone: AutoMovieHumanoidBone,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const angles: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
      type: key.type,
      time: key.time,
      value: {
        x:
          (key.changed.joints[bone]?.[0] ?? 0) -
          (key.beneath.joints[bone]?.[0] ?? 0),
        y:
          (key.changed.joints[bone]?.[1] ?? 0) -
          (key.beneath.joints[bone]?.[1] ?? 0),
        z:
          (key.changed.joints[bone]?.[2] ?? 0) -
          (key.beneath.joints[bone]?.[2] ?? 0),
      },
    }),
  );
  return angles.some(
    (key: AutoMovieEngineMotionKeyCurve.IVectorKey): boolean =>
      AutoMovieEngineVector3.length(key.value) > 0,
  )
    ? [prepareHumanJointTrack({ from, to, bone, blend: "add", angles })]
    : [];
}
