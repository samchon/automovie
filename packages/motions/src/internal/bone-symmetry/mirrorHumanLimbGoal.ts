import type {
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import { flip as humanArmMirrorFlip } from "../arm-trajectory/human-arm-mirror/flip";
import { framed as humanArmMirrorFramed } from "../arm-trajectory/human-arm-mirror/framed";
import { opposite as humanArmMirrorOpposite } from "../arm-trajectory/human-arm-mirror/opposite";
import { pressed as humanArmMirrorPressed } from "../arm-trajectory/human-arm-mirror/pressed";
import { reflected as humanArmMirrorReflected } from "../arm-trajectory/human-arm-mirror/reflected";
import { turn as humanArmMirrorTurn } from "../arm-trajectory/human-arm-mirror/turn";

/**
 * A limb goal's mirror image: its points and its contact with their lateral
 * component negated (world, or local to the bone it is attached to, which a
 * median-plane mirror maps alike), its rotation mirrored, the bone it rides
 * and the colliders it keeps clear of or lies on taken to the other side. A
 * reference's clinical angles are a side's own, so the mirrored limb reads
 * them as they are.
 * Parameter goal: The goal.
 * Returns: Its mirror image.
 */
export function mirrorHumanLimbGoal(
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: humanArmMirrorFlip(goal.point),
    bend: humanArmMirrorFlip(goal.bend),
    ...(goal.rotation === undefined
      ? {}
      : { rotation: humanArmMirrorTurn(goal.rotation) }),
    ...(goal.contact === undefined
      ? {}
      : { contact: humanArmMirrorFlip(goal.contact) }),
    ...(goal.limits === undefined
      ? {}
      : {
          limits: goal.limits.map(
            (
              limit: IAutoMovieHumanEffectorPointLimit,
            ): IAutoMovieHumanEffectorPointLimit => ({
              ...limit,
              contact: humanArmMirrorFlip(limit.contact),
            }),
          ),
        }),
    ...(goal.on === undefined ? {} : { on: humanArmMirrorOpposite(goal.on) }),
    ...(goal.clear === undefined
      ? {}
      : { clear: goal.clear.map(humanArmMirrorReflected) }),
    ...(goal.clearExternal === undefined
      ? {}
      : {
          clearExternal: goal.clearExternal.map(
            (
              external: NonNullable<
                IAutoMovieHumanLimbGoal["clearExternal"]
              >[number],
            ): NonNullable<IAutoMovieHumanLimbGoal["clearExternal"]>[number] =>
              humanArmMirrorPressed(humanArmMirrorFramed(external)),
          ),
        }),
    ...(goal.rests === undefined
      ? {}
      : { rests: goal.rests.map(humanArmMirrorReflected) }),
    ...(goal.clearanceOn === undefined
      ? {}
      : {
          clearanceOn: {
            clear: goal.clearanceOn.clear.map(humanArmMirrorReflected),
            rests: goal.clearanceOn.rests.map(humanArmMirrorReflected),
          },
        }),
  };
}
