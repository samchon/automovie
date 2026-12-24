import type {
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";
import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import type { IHumanLidKeyRow } from "./IHumanLidKeyRow";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";

/**
 * Poses at which `prepareHumanLidTargets` samples one eye's lids.
 *
 * Each driven lid or gaze shape reaches its full weight at one of them, where
 * every shape sampled after it still rests.
 *
 * @param side The eye.
 */
export function listHumanLidKeys(
  side: "left" | "right",
): readonly IAutoMovieHumanSkinInstancePatch[] {
  const suffix: string = side === "left" ? "Left" : "Right";
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  function gaze(flexion: number, twist: number): IAutoMovieJointPose[] {
    return [{ bone: `${side}Eye`, flexion, abduction: null, twist }];
  }
  return [
    ...listHumanLidKeyRows().flatMap((
      { channel, levels }: IHumanLidKeyRow,
    ): IAutoMovieHumanSkinInstancePatch[] =>
      levels.map((level: number): IAutoMovieHumanSkinInstancePatch => ({
        expressionWeights: { [`${channel}${suffix}`]: level },
      }))),
    ...[
      [HUMAN_EYE_TURN.down, 0],
      [-HUMAN_EYE_TURN.up, 0],
      [0, outward * HUMAN_EYE_TURN.outer],
      [0, -outward * HUMAN_EYE_TURN.inner],
    ].flatMap((
      [flexion, twist]: number[],
    ): IAutoMovieHumanSkinInstancePatch[] =>
      HUMAN_LID_KEYS.gaze.map((
        share: number,
      ): IAutoMovieHumanSkinInstancePatch => ({
        joints: gaze(share * flexion!, share * twist!),
      }))),
    {
      joints: gaze(HUMAN_EYE_TURN.down, 0),
      expressionWeights: { [`eyeBlink${suffix}`]: 1 },
    },
    {
      expressionWeights: { [`eyeBlink${suffix}`]: 1, [`eyeSquint${suffix}`]: 1 },
    },
  ];
}
