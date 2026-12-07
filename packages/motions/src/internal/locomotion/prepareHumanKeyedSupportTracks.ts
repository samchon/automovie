import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTurnHumanPosture,
} from "@automovie/interface";

import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

export function prepareHumanKeyedSupportTracks(keys: readonly IKey[], end: number): IAutoMovieMotionHumanPreparedTrack[] {
  const roots: readonly IAutoMovieMotionHumanTurnHumanPosture.ITurned[] =
    keys.map(({ posture }: IKey) => turnHumanPosture(posture));
  const bones: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  for (const { posture } of keys)
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[]) bones.add(bone);
  return [
    prepareHumanRootTrack({
      start: 0, end,
      position: keys.map(
        ({ time, type }: IKey, index: number): AutoMovieEngineMotionKeyCurve.IVectorKey =>
          ({ time, type, value: roots[index]!.position }),
      ),
      rotation: keys.map(
        ({ time, type }: IKey, index: number): AutoMovieEngineMotionKeyCurve.IRotationKey =>
          ({ time, type, value: roots[index]!.rotation }),
      ),
    }),
    ...[...bones].map((bone: AutoMovieHumanoidBone) =>
      prepareHumanJointTrack({
        bone, start: 0, end, blend: "replace",
        angles: keys.map(({ time, type, posture }: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
          const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
          return { time, type, value: { x, y, z } };
        }),
      }),
    ),
  ];
}
