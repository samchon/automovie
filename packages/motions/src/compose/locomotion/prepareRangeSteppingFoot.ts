import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import type { ISteppingFootSide as ISide } from "./ISteppingFootSide";
import type { ISteppingFootStep as IStep } from "./ISteppingFootStep";
import { WALK_LEG_ROCKER } from "./WALK_LEG_ROCKER";
import { prepareRangeSteppingFootHip as prepareHip } from "./prepareRangeSteppingFootHip";
import { prepareRangeSteppingFootSide as prepareSide } from "./prepareRangeSteppingFootSide";
import { prepareRangeSteppingFootStep as prepareStep } from "./prepareRangeSteppingFootStep";
import { prepareWalkLegHeelRise } from "./prepareWalkLegHeelRise";

/*
 * Keep the forefoot on its authored path as the heel rises within the ankle's
 * range.
 * Parameter body: The performer's foot surface and measured leg segments.
 * Parameter side: The foot taking the step.
 * Returns: The posture with a ranged heel and reciprocal toe extension, by the
 * lowered, balanced posture with the stepping leg's ankle goal; the available
 * ankle dorsiflexion in degrees, by default the unloaded limit; and the pitch
 * the rule reaches here, solved in preparation (`rangeSteppingFoot.pitch`),
 * searched here when absent.
 */
export function prepareRangeSteppingFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  dorsal?: number,
  solved?: number,
) => IAutoMovieMotionHumanPosture {
  const step: (posture: IAutoMovieMotionHumanPosture) => IStep = prepareStep(
    body,
    side,
  );
  const rise: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, side);
  const hip: ReturnType<typeof prepareHip> = prepareHip(body, side);
  const fields: ISide = prepareSide(side);
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  return (posture, dorsal, solved) => {
    const { goal, placement, direction, forefoot }: IStep = step(posture);
    const pitch: number =
      solved ??
      rise(
        forefoot,
        direction.heading,
        WALK_LEG_ROCKER,
        dorsal,
      )(hip(posture), direction.pitch);
    if (pitch === direction.pitch) return posture;
    const foot: IAutoMovieMotionHumanFoot.IPlacement = pivot(
      forefoot,
      direction.heading,
      pitch,
      0,
      humanFootRoll(placement.rotation),
    );
    const toes: readonly [number, number, number] = fields.toes(posture) ?? [
      0, 0, 0,
    ];
    const extended: readonly [number, number, number] = [
      toes[0] + direction.pitch - pitch,
      toes[1],
      toes[2],
    ];
    const leg: IAutoMovieHumanLimbGoal = {
      ...goal,
      point: foot.ankle,
      rotation: foot.rotation,
    };
    return fields.written(posture, extended, leg);
  };
}
