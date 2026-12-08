import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import type { IKey } from "./IKey";

/**
 * Every joint a key writes outside the retained grip channels, at the keys.
 */
export function joints(
  keys: readonly IKey[],
  end: number,
  held: ReadonlySet<AutoMovieMotionHumanChannel>,
): IAutoMovieMotionHumanPreparedTrack[] {
  // Every bone the keys write, in the order each first appears.
  const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
    Object.assign(
      {},
      ...keys.map((key: IKey): IAutoMovieMotionHumanPosture["joints"] => key.posture.joints),
    ),
  ) as AutoMovieHumanoidBone[];
  return bones
    .filter((bone) => !held.has(motionHumanChannel(bone)))
    .map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
        prepareHumanJointTrack({
          start: 0,
          end,
          bone,
          blend: "replace",
          angles: keys.map(
            (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [x, y, z] = key.posture.joints[bone] ?? [0, 0, 0];
              return { type: key.type, time: key.time, value: { x, y, z } };
            },
          ),
        }),
    );
}
