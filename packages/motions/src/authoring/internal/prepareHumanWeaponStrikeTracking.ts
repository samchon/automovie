import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingAim,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieRigidTransform,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../AutoMovieMotionHumanVariation";
import { StrikingAim } from "./StrikingAim";
import { prepareHumanFrame } from "./prepareHumanFrame";

/** Bind committed aim and its optional delayed observations on action seconds. */
export function prepareHumanWeaponStrikeTracking(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  tracking: IAutoMovieMotionHumanWeapon.IStrike["tracking"],
  start: number,
  time: number,
): ITrackedStrike | undefined {
  if (tracking === undefined || tracking === "live") return undefined;
  const frame: ReturnType<ReturnType<typeof prepareHumanFrame>> =
    prepareHumanFrame(context, target)();
  const launch: IAutoMovieRigidTransform = frame.at(start);
  const point = (t: number): IAutoMovieVector3 =>
    t === start ? launch.position : frame.at(t).position;
  if (tracking === "launch")
    return {
      target: {
        type: "world",
        transform: {
          position: StrikingAim.preparePredict(point, time, StrikingAim.STEP)(start),
          rotation: launch.rotation,
        },
      },
      corrections: [],
      displacement: (): IAutoMovieVector3 => ORIGIN,
      variations: [],
    };

  const reaction: IAutoMovieMotionHumanVariation.IReacted =
    AutoMovieMotionHumanVariation.reaction(context, { stimulus: "weapon.aim" });
  const tracker: IAutoMovieMotionHumanStrikingAim.ITracker = StrikingAim.track(
    point,
    {
      launch: start,
      impact: time,
      delay: reaction.delay,
      step: StrikingAim.STEP,
      shortest: StrikingAim.SHORTEST,
    },
    ORIGIN,
  );
  return {
    target: {
      type: "world",
      transform: { position: tracker.planned, rotation: launch.rotation },
    },
    corrections: tracker.units(time).filter(
      ({ displacement }: IAutoMovieSuperposeMinimumJerk.IUnit): boolean =>
        !AutoMovieEngineVector3.equals(displacement, ORIGIN),
    ),
    displacement: (): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(tracker.goal(time), tracker.planned),
    variations: reaction.uses,
  };
}

interface ITrackedStrike {
  target: IAutoMovieMotionFrameTargetWorld;
  corrections: readonly IAutoMovieSuperposeMinimumJerk.IUnit[];
  displacement(): IAutoMovieVector3;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
