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
import { listHumanLidStops } from "./listHumanLidStops";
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
  const rig = skin.model.rig!.rig;
  const joints = readHumanLidChannels(side, rig);
  const closure = rig.couplings?.find(
    (row) => row.type === "sum" && row.id === side + "UpperLid.closure",
  );
  const rows = closure?.type === "sum" && closure.range.most > 0
    ? listHumanLidStops(side, joints, closure.range.most)
    : listHumanLidKeyRows();
  const motions: readonly HumanLidMotion[] = listHumanLidMotions(
    `${side}Eye`,
    joints,
    rows,
  );
  const shapes: ReadonlySet<string> = new Set(
    (skin.bodyMesh.targets ?? []).map(({ name }): string => name),
  );
  function pose(
    moving: readonly HumanLidMotion[],
    level: number,
  ): IAutoMovieHumanSkinInstancePatch {
    return {
      values: moving.map((motion): IAutoMovieRigPose.IValue =>
        "axis" in motion
          ? {
              coordinate: { of: `${side}Eye`, axis: motion.axis },
              value: level * motion.angle,
            }
          : { coordinate: { of: motion.name }, value: level },
      ),
    };
  }
  return [
    ...rows.flatMap((
      { channel, levels }: IHumanLidKeyRow,
    ): IAutoMovieHumanSkinInstancePatch[] => {
      const motion: HumanLidMotion | undefined = motions.find((
        { name },
      ): boolean => name === `${channel}${suffix}`);
      return motion === undefined ? [] : levels.map((level: number) => pose([motion], level));
    }),
    ...motions.filter((motion): boolean => "axis" in motion).flatMap((
      motion: HumanLidMotion,
    ) =>
      HUMAN_LID_KEYS.gaze.map((share: number) => pose([motion], share))),
    ...listHumanLidGroups(motions).filter((group): boolean => shapes.has(nameHumanLidGroup(group)))
      .map((group) => pose(group, 1)),
  ];
}
