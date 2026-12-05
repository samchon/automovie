import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanLadder, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";
import { prepareHumanFrame } from "../../floor-support/crawl/prepareHumanFrame";

/*
 * A ladder as a climb reads it off the scene's prop: a fixture whose rungs are
 * its `rung1` upward, each a bar facing the climber (`createLadder`'s
 * contacts), placed where the scene stands it.
 */

/**
 * Prepare the rung material one climb's footprint and grip plan read.
 *
 * @param ladder The unchanged resolved ladder at the action's start.
 * @returns A fresh world-metre rung centre for a rung index, 1 the lowest
 *   and 0 the floor under the rungs, and local lateral x in metres, `x`
 *   left.
 */
export function prepareRung(
  ladder: IAutoMovieMotionHumanLadder.ILadder,
): (
  index: number,
  x: number,
  surface?: "center" | "crown",
) => IAutoMovieVector3 {
  const frame: IHumanFramePrepared = prepareHumanFrame(ladder.frame);
  const spacing: number = ladder.spacing;
  const ahead: number = ladder.ahead;
  const radius: number = ladder.radius;
  const rungs: readonly IAutoMovieMotionHumanLadder.IRung[] | undefined =
    ladder.rungs;
  return (
    index: number,
    x: number,
    surface = "center",
  ): IAutoMovieVector3 => {
    const rung: IAutoMovieMotionHumanLadder.IRung | undefined =
      rungs?.[index - 1];
    if (rung === undefined)
      return frame.point({
        x,
        y: index * spacing + (surface === "crown" ? radius : 0),
        z: ahead,
      });
    const lane: number = Math.max(
      -rung.width / 2,
      Math.min(rung.width / 2, x),
    );
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      rung.center,
      rung.axis,
      lane,
    );
    return surface === "crown"
      ? AutoMovieEngineVector3.add(center, rung.crown)
      : center;
  };
}
