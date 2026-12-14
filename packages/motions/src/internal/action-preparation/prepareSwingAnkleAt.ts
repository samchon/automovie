import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootLowest } from "../foot-support/prepareHumanFootLowest";
import { WALK_REACH_FADE } from "../locomotion/WALK_REACH_FADE";
import { prepareWalkLegAnkleRange } from "../locomotion/prepareWalkLegAnkleRange";

/**
 * Keep an airborne ankle within its range under the current hip.
 *
 * @param body The displayed leg geometry.
 * @param side The swinging foot.
 * @param entry The foot rotation at release.
 * @param anchor The sole height or forefoot position to preserve.
 * @returns The placement at the swing ratio and the live hip centre.
 */
export function prepareSwingAnkleAt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  entry: IAutoMovieQuaternion,
  anchor: "sole" | "forefoot" = "sole",
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  u: number,
  centre: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const place: (foot: IAutoMovieMotionHumanFoot.IPlacement, rotation: IAutoMovieQuaternion) => IAutoMovieMotionHumanFoot.IPlacement =
    anchor === "sole" ? prepareSolePlacement() : prepareForefootPlacement();
  const limit: ReturnType<ReturnType<typeof prepareWalkLegAnkleRange>> =
    prepareWalkLegAnkleRange(body, true)(humanFootHeading(entry));
  const share: (u: number) => number = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    u: number,
    centre: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (u <= 0 || u >= 1) return foot;
    const ranged: IAutoMovieQuaternion = limit(
      centre,
      foot.ankle,
      foot.rotation,
    );
    if (ranged === foot.rotation) return foot;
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
    const lesserDrop: (a: number, b: number) => number =
      AutoMovieEngineMotionSampling.prepareSmoothMinimum(
        AutoMovieEngineFilmTolerance.REFINEMENT / 2,
      );
    return (
      foot: IAutoMovieMotionHumanFoot.IPlacement,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      const drop: number = -lesserDrop(
        0,
        lowest({ ankle: foot.ankle, rotation }) - lowest(foot),
      );
      return { ankle: { ...foot.ankle, y: foot.ankle.y + drop }, rotation };
    };
  }

  function prepareForefootPlacement(): typeof place {
    const point: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
      prepareHumanFootPoint(body, side, "mtp")();
    return (
      foot: IAutoMovieMotionHumanFoot.IPlacement,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieMotionHumanFoot.IPlacement => ({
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
