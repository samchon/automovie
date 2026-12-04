import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPropReader, IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";

import type { IPair as ILadderAccessRailsPair } from "./IPair";
import type { IRail as ILadderAccessRailsRail } from "./IRail";
import { UPRIGHT } from "./UPRIGHT";

/*
 * The two upright side rails of a fixed ladder, which the hands take before the
 * feet cross between the rungs and the landing: the ladder's `bar` affordances
 * whose ids end in `Rail`, sorted to the climber's left and right by their
 * offset in the ladder's frame.
 */

/**
 * Prepare the reading of the ladder's upright side rails.
 * Parameter ladder: The ladder prop's reader.
 * Parameter frame: The ladder's frame.
 * Returns: At time `t`, both rails, or undefined when either side
 * lacks an upright rail.
 */
export function prepareRead(
  ladder: Pick<IAutoMovieMotionHumanPropReader, "prop" | "frame">,
  frame: Pick<IHumanFramePrepared, "local">,
): (t: number) => ILadderAccessRailsPair | undefined {
  const bars: IAutoMovieAffordance[] = (ladder.prop.affordances ?? []).filter(
    (item: IAutoMovieAffordance): boolean =>
      item.kind === "bar" &&
      item.id.endsWith("Rail") &&
      (item.length ?? 0) > 0,
  );
  return (t: number): ILadderAccessRailsPair | undefined => {
    const model: IAutoMovieRigidTransform = ladder.frame(t);
    const rails: ILadderAccessRailsRail[] = bars.map((bar: IAutoMovieAffordance): ILadderAccessRailsRail => {
      const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        model.position,
        AutoMovieEngineQuaternion.rotateVector(
          model.rotation,
          bar.frame.translation,
        ),
      );
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(model.rotation, bar.frame.rotation),
        { x: 1, y: 0, z: 0 },
      );
      return {
        id: bar.id,
        x: frame.local(center).x,
        center,
        axis,
        half: (bar.length! - (bar.aperture ?? 0)) / 2,
      };
    });
    const left: ILadderAccessRailsRail | undefined = rails.find(
      (rail: ILadderAccessRailsRail): boolean => rail.x > 0 && Math.abs(rail.axis.y) > UPRIGHT,
    );
    const right: ILadderAccessRailsRail | undefined = rails.find(
      (rail: ILadderAccessRailsRail): boolean => rail.x < 0 && Math.abs(rail.axis.y) > UPRIGHT,
    );
    return left === undefined || right === undefined
      ? undefined
      : { left, right };
  };
}
