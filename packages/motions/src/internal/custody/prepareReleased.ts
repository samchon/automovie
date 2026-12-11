import { AutoMovieEngineAir, AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieBallisticSolution,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanCustodyRebound } from "../prop-custody/prepareHumanCustodyRebound";
import type { IPlannedAim } from "./IPlannedAim";
import type { IReleased } from "./IReleased";
import { prepareAimed } from "./prepareAimed";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * The release velocity a launch's aim asks, from the release point read on
 * the composed posture: a parabola through a target at a flight time, angle
 * or speed, a stated velocity, or a single bounce back into the hand.
 * A rebound uses the same prepared attachment at its own return second.
 */
export function prepareReleased<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  heldFrame: (t: number) => IAutoMovieRigidTransform,
  aim: IAutoMovieMotionHumanCustody.IAim<Instant>,
  restitution: number | undefined,
): (release: IReleased) => IPlannedAim {
  if (aim.type === "speed") {
    HumanMotionBound.above("aim.speed", aim.speed, 0, "m/s");
    return (release: IReleased): IPlannedAim => {
      const solution: IAutoMovieBallisticSolution | null =
        AutoMovieEngineAir.prepareSolveBallisticLaunch(
          release.point,
          aim.speed,
          AutoMovieEngineGravity.DOWN,
          aim.arc === "high" ? "high" : "direct",
        )(aim.point);
      if (solution === null)
        throw createHumanMotionAbort({
          kind: "reach",
          axis: "target",
          value: aim.point,
          reason: "the prop cannot reach this point at the stated speed",
          fix: "aim at a closer point or raise the release speed",
        });
      return { velocity: solution.velocity, aim };
    };
  }
  if (aim.type !== "rebound") {
    const aimed: ReturnType<typeof prepareAimed> = prepareAimed(context, aim);
    return (release: IReleased): IPlannedAim =>
      aimed(release.time, release.point, release.shift);
  }
  const surface: ((t: number) => IAutoMovieRigidTransform) | undefined =
    aim.surface === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.surface });
  return (release: IReleased): IPlannedAim => {
    const hand: IAutoMovieVector3 = heldFrame(release.back!).position;
    const floor: number = (
      surface ?? AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "surface", under: release.point },
      })
    )(release.time).position.y;
    const velocity: IAutoMovieVector3 | undefined =
      prepareHumanCustodyRebound(
        floor,
        restitution!,
        AutoMovieEngineGravity.STANDARD,
        release.ball,
      )(release.point, hand, release.back! - release.time);
    if (velocity === undefined)
      throw createHumanMotionAbort({
        kind: "reach",
        axis: "aim.at",
        value: release.back!,
        reason:
          "the release point or the hand is not above the surface the prop bounces on",
        fix: "release and take the prop back above the surface",
      });
    const returning: IAutoMovieMotionHumanHeld.IHeld | undefined = release.returning;
    return {
      velocity,
      ...(returning === undefined ? {} : {
        rebound: {
          time: release.back!,
          side: returning.side,
          grip: returning.frame,
          floor,
          restitution: restitution!,
        },
      }),
    };
  };
}
