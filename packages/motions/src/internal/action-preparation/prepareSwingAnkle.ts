import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import {
  prepareHumanFootLowest,
} from "../../posture/internal/prepareHumanFootLowest";
import {
  prepareHumanFootPoint,
} from "../../posture/internal/prepareHumanFootPoint";
import { WALK_REACH_FADE } from "../../compose/locomotion/WALK_REACH_FADE";
import { prepareWalkLegAnkleRange } from "../../compose/locomotion/prepareWalkLegAnkleRange";
import { prepareShuffleBone } from "../locomotion-shuffle/prepareShuffleBone";
import type { IHumanShuffleSpan } from "../locomotion-shuffle/IHumanShuffleSpan";

/** Pitch a swinging foot within its unloaded range and retain its sole height. */
export function prepareSwingAnkle(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  root: IAutoMovieMotionHumanPreparedRoot,
  anchor: "sole" | "forefoot" = "sole",
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  time: number,
  window: IHumanShuffleSpan,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const hip: ReturnType<typeof prepareShuffleBone> =
    prepareShuffleBone(context, root, `${side}UpperLeg`);
  const place: (foot: IAutoMovieMotionHumanFoot.IPlacement, rotation: IAutoMovieQuaternion) => IAutoMovieMotionHumanFoot.IPlacement =
    anchor === "sole" ? prepareSolePlacement() : prepareForefootPlacement();
  const limit: ReturnType<ReturnType<typeof prepareWalkLegAnkleRange>> =
    prepareWalkLegAnkleRange(body)(humanFootHeading(entry.feet[side].rotation));
  const share: (u: number) => number = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (foot, time, { start, end }): IAutoMovieMotionHumanFoot.IPlacement => {
    if (time <= start || time >= end) return foot;
    const centre: IAutoMovieVector3 = hip(time).position;
    const ranged: IAutoMovieQuaternion = limit(
      centre,
      foot.ankle,
      foot.rotation,
    );
    if (ranged === foot.rotation) return foot;
    const u: number = (time - start) / (end - start);
    const blend: number = share(Math.min(u, 1 - u) / WALK_REACH_FADE);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(foot.rotation, ranged)(
      blend,
    );
    const placed: IAutoMovieMotionHumanFoot.IPlacement = place(foot, rotation);
    const final: IAutoMovieQuaternion = limit(centre, placed.ankle, rotation);
    return final === rotation
      ? placed
      : place(
          foot,
          AutoMovieEngineQuaternion.prepareSlerp(rotation, final)(blend),
        );
  };

  function prepareSolePlacement(): typeof place {
    const lowest: ReturnType<typeof prepareHumanFootLowest> = prepareHumanFootLowest(
      body,
      side,
    );
    return (foot, rotation) => {
      const drop: number = Math.max(
        0,
        lowest(foot) - lowest({ ankle: foot.ankle, rotation }),
      );
      return { ankle: { ...foot.ankle, y: foot.ankle.y + drop }, rotation };
    };
  }

  function prepareForefootPlacement(): typeof place {
    const point: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
      prepareHumanFootPoint(body, side, "mtp")();
    return (foot, rotation) => ({
      rotation,
      ankle: AutoMovieEngineVector3.add(
        foot.ankle,
        AutoMovieEngineVector3.subtract(
          point(foot),
          point({ ankle: foot.ankle, rotation }),
        ),
      ),
    });
  }
}
