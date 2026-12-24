import type { IAutoMovieHumanPreparedSkin, IAutoMovieJointPose } from "@automovie/interface";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { humanCaptureChinToChest } from "./humanCaptureChinToChest";
import { humanCaptureDialoguePoses } from "./humanCaptureDialoguePoses";
import { prepareHumanCaptureLimit } from "./prepareHumanCaptureLimit";
import { prepareHumanCapturePose } from "./prepareHumanCapturePose";
import type { IHumanCapturePhrase } from "./viseme/IHumanCapturePhrase";

/**
 * Combine the same clinical body poses with expressions and dialogue.
 *
 * The first three actions are stills. Each of the two reaches then plays
 * every sample of the same phrase, including its silent transitions.
 *
 * @param chest The pose with the arm across the chest.
 */
export function listHumanCaptureCombinedActions(
  prepared: IAutoMovieHumanPreparedSkin,
  phrase: IHumanCapturePhrase,
  chest: readonly IAutoMovieJointPose[],
): IHumanCaptureAction[] {
  const { skeleton }: IAutoMovieHumanPreparedSkin = prepared;
  const limit: ReturnType<typeof prepareHumanCaptureLimit> =
    prepareHumanCaptureLimit(skeleton);
  const poses: ReturnType<typeof humanCaptureDialoguePoses> =
    humanCaptureDialoguePoses(limit);
  const poseOf: ReturnType<typeof prepareHumanCapturePose> = prepareHumanCapturePose(prepared);
  function pose(
    entry: IHumanCapturePoseEntry,
  ): IHumanCaptureAction["sample"]["pose"] {
    return poseOf(entry.joints);
  }
  const actions: IHumanCaptureAction[] = [
    {
      name: "smiling squat",
      sample: {
        pose: pose(poses.squat),
        expression: { preset: "happy", intensity: 1, blendshapes: null },
      },
    },
    {
      name: "open jaw chin to chest",
      sample: {
        pose: {
          skeleton: skeleton.id,
          root: null,
          joints: humanCaptureChinToChest(limit),
        },
        expression: {
          preset: "neutral",
          intensity: 1,
          blendshapes: [{ channel: "jawOpen", weight: 1 }],
        },
      },
    },
    {
      name: "tilted head blink",
      sample: {
        pose: pose(poses.tilt),
        expression: { preset: "blink", intensity: 1, blendshapes: null },
      },
    },
  ];
  const across: IHumanCapturePoseEntry = {
    name: "arm-across-chest",
    joints: chest,
  };
  for (const entry of [across, poses.overhead]) {
    const held: IHumanCaptureAction["sample"]["pose"] = pose(entry);
    for (let frame: number = 0; frame < phrase.frames; ++frame)
      actions.push({
        name: `${entry.name} phrase ${frame}`,
        sample: { pose: held, expression: phrase.at(frame) },
      });
  }
  return actions;
}
