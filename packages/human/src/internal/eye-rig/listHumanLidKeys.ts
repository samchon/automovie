import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import type { HumanLidMotion } from "./HumanLidMotion";
import type { IHumanLidKeyRow } from "./IHumanLidKeyRow";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";
import { listHumanLidMotions } from "./listHumanLidMotions";
import { listHumanLidPairs } from "./listHumanLidPairs";
import { nameHumanLidPair } from "./nameHumanLidPair";

/**
 * Poses at which `prepareHumanLidTargets` sampled one eye's lids.
 *
 * Each driven lid or gaze shape reaches its full weight at one of them, where
 * every shape sampled after it still rests.
 *
 * @param side The eye.
 * @param skin The skin whose lids were sampled.
 */
export function listHumanLidKeys(
  side: "left" | "right",
  skin: Pick<IAutoMovieHumanPreparedSkin, "model" | "bodyMesh">,
): readonly IAutoMovieHumanSkinInstancePatch[] {
  const suffix: string = side === "left" ? "Left" : "Right";
  const motions: readonly HumanLidMotion[] = listHumanLidMotions(`${side}Eye`, skin.model.expressionJoints ?? []);
  const shapes: ReadonlySet<string> = new Set((skin.bodyMesh.targets ?? []).map(({ name }): string => name));
  function pose(moving: readonly HumanLidMotion[], level: number): IAutoMovieHumanSkinInstancePatch {
    const eye: IAutoMovieJointPose = { bone: `${side}Eye`, flexion: 0, abduction: null, twist: 0 };
    const weights: Record<string, number> = {};
    for (const motion of moving)
      if ("axis" in motion) eye[motion.axis] = level * motion.angle;
      else weights[motion.name] = level;
    return {
      ...(moving.some((motion): boolean => "axis" in motion) ? { joints: [eye] } : {}),
      ...(Object.keys(weights).length ? { expressionWeights: weights } : {}),
    };
  }
  return [
    ...listHumanLidKeyRows().flatMap(({ channel, levels }: IHumanLidKeyRow): IAutoMovieHumanSkinInstancePatch[] => {
      const motion: HumanLidMotion | undefined = motions.find(({ name }): boolean => name === `${channel}${suffix}`);
      return motion === undefined ? [] : levels.map((level: number) => pose([motion], level));
    }),
    ...motions.filter((motion): boolean => "axis" in motion).flatMap((motion: HumanLidMotion) =>
      HUMAN_LID_KEYS.gaze.map((share: number) => pose([motion], share))),
    ...listHumanLidPairs(motions).filter((pair): boolean => shapes.has(nameHumanLidPair(pair)))
      .map((pair) => pose(pair, 1)),
  ];
}
