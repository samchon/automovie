import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import type { HumanLidMotion } from "./HumanLidMotion";
import type { IHumanLidKeyRow } from "./IHumanLidKeyRow";
import { listHumanLidGroups } from "./listHumanLidGroups";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";
import { listHumanLidMotions } from "./listHumanLidMotions";
import { nameHumanLidGroup } from "./nameHumanLidGroup";
import { readHumanLidChannels } from "./readHumanLidChannels";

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
  const motions: readonly HumanLidMotion[] = listHumanLidMotions(
    `${side}Eye`,
    readHumanLidChannels(side, skin.model.rig!.rig),
  );
  const shapes: ReadonlySet<string> = new Set((skin.bodyMesh.targets ?? []).map(({ name }): string => name));
  function pose(moving: readonly HumanLidMotion[], level: number): IAutoMovieHumanSkinInstancePatch {
    return {
      values: moving.map((motion): IAutoMovieRigPose.IValue =>
        "axis" in motion
          ? { coordinate: { of: `${side}Eye`, axis: motion.axis }, value: level * motion.angle }
          : { coordinate: { of: motion.name }, value: level }),
    };
  }
  return [
    ...listHumanLidKeyRows().flatMap(({ channel, levels }: IHumanLidKeyRow): IAutoMovieHumanSkinInstancePatch[] => {
      const motion: HumanLidMotion | undefined = motions.find(({ name }): boolean => name === `${channel}${suffix}`);
      return motion === undefined ? [] : levels.map((level: number) => pose([motion], level));
    }),
    ...motions.filter((motion): boolean => "axis" in motion).flatMap((motion: HumanLidMotion) =>
      HUMAN_LID_KEYS.gaze.map((share: number) => pose([motion], share))),
    ...listHumanLidGroups(motions).filter((group): boolean => shapes.has(nameHumanLidGroup(group)))
      .map((group) => pose(group, 1)),
  ];
}
