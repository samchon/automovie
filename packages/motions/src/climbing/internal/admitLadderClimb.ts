import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLadder,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";

/*
 * Admit a standing entry before a fixed ladder (`climbLadder`): facing it
 * within the defaults key `ladder.facing`, the toes within `ladder.near` of
 * the rungs, the feet between the rails and on every rung they climb, and
 * enough rungs above the hands. The hands take the rung nearest
 * `ladder.gripDrop` upper arms below the shoulders, each in its shoulder's
 * plane (the upper arm's rest offset); the feet keep their lateral places.
 * Parameter context: The climb's context.
 * Parameter ladder: The ladder.
 * Parameter count: How many rungs the feet climb.
 * Returns: The admitted entry, with the defaults it read.
 * Refuses (parameter) on `facing`, `toes`, `beside`, `rungs` and
 * `<rung>.<side>Foot` when the entry falls outside its bound.
 */
export function admitLadderClimb(
  context: IAutoMovieMotionHumanActionContext,
  ladder: IAutoMovieMotionHumanLadder.ILadder,
  count: number,
): admitLadderClimb.IAdmitted {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const facing: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "ladder.facing" });
  const near: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "ladder.near" });
  const drop: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "ladder.gripDrop" });
  AutoMovieMotionHumanRefusal.Bound.within(
    "facing",
    Math.abs(
      AutoMovieEngineMath.wrapDegrees(
        context.entry.posture.yaw - ladder.frame.yaw,
      ),
    ),
    0,
    facing.value,
    "degrees",
  );
  function entered(link: string): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "link", link },
    })(0).position;
  }
  const local: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal(ladder.frame);
  const toes: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: entered("leftToes"),
    right: entered("rightToes"),
  };
  AutoMovieMotionHumanRefusal.Bound.within(
    "toes",
    -Math.max(
      local(toes.left).z,
      local(toes.right).z,
    ),
    0,
    near.value,
    "m",
  );
  const feet: Record<AutoMovieHumanSide, number> = {
    left: local(entered("leftFoot")).x,
    right: local(entered("rightFoot")).x,
  };
  AutoMovieMotionHumanRefusal.Bound.within(
    "beside",
    Math.abs((feet.left + feet.right) / 2),
    0,
    ladder.width / 2,
    "m",
  );
  const rungs: readonly IAutoMovieMotionHumanLadder.IRung[] = ladder.rungs!;
  const grip: number =
    body.measure.shoulderHeight - drop.value * body.measure.upperArm;
  function off(index: number): number {
    return Math.abs(rungs[index]!.center.y - ladder.frame.origin.y - grip);
  }
  const hands: number =
    1 +
    rungs.reduce(
      (
        nearest: number,
        _: IAutoMovieMotionHumanLadder.IRung,
        index: number,
      ): number => (off(index) < off(nearest) ? index : nearest),
      0,
    );
  AutoMovieMotionHumanRefusal.Bound.within(
    "rungs",
    hands + count,
    1,
    ladder.count,
    "",
  );
  for (const rung of rungs.slice(0, count))
    for (const side of ["left", "right"] as const)
      AutoMovieMotionHumanRefusal.Bound.within(
        `${rung.id}.${side}Foot`,
        Math.abs(feet[side]),
        0,
        rung.width / 2,
        "m",
      );
  return {
    hands,
    lane: {
      left: body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!.x,
      right: body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!.x,
    },
    feet,
    toes,
    defaults: [facing.use, near.use, drop.use],
  };
}
export namespace admitLadderClimb {
  /*
   * An admitted entry.
   */
  export interface IAdmitted {
    /*
     * The hands' first rung, 1 the lowest.
     */
    hands: number;

    /*
     * Each hand's lateral place in the ladder's frame, metres, `x` left.
     */
    lane: Record<AutoMovieHumanSide, number>;

    /*
     * Each foot's lateral place in the ladder's frame, metres, `x` left.
     */
    feet: Record<AutoMovieHumanSide, number>;

    /*
     * Each foot's toes on the floor at the entry, world metres.
     */
    toes: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * The defaults the admission read, for the plan's report.
     */
    defaults: IAutoMovieMotionHumanDefault.IUse[];
  }
}
