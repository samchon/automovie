import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionPropLaunchAimAngle,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { aimHumanCustodyAngle } from "../prop-custody/aimHumanCustodyAngle";
import type { IPlannedAim } from "./IPlannedAim";
import { ballistic } from "./ballistic";

/** Solve target, angle and velocity aims for either a release or an impact. */
export function prepareAimed(
  context: IAutoMovieMotionHumanActionContext,
  aim: Exclude<IAutoMovieMotionHumanCustody.IStrikeAim, { type: "deflect" }>,
): (
  t: number,
  point: IAutoMovieVector3,
  shift?: IAutoMovieVector3,
) => IAutoMovieResult<IPlannedAim, IAutoMovieMotionError, null> {
  switch (aim.type) {
    case "velocity":
      return (): IAutoMovieResult<IPlannedAim, IAutoMovieMotionError, null> => ({
        success: true,
        value: { velocity: { ...aim.velocity } },
      });
    case "target": {
      const target: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IAutoMovieResult<IPlannedAim, IAutoMovieMotionError, null> => {
        const arrival: IAutoMovieVector3 = target(t + aim.duration).position;
        const goal: IAutoMovieVector3 = shift === undefined
          ? arrival
          : AutoMovieEngineVector3.add(arrival, shift);
        return {
          success: true,
          value: {
            velocity: ballistic(point, goal, aim.duration),
            aim: { point: goal, duration: aim.duration },
          },
        };
      };
    }
    case "angle": {
      const aimed: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IAutoMovieResult<IPlannedAim, IAutoMovieMotionError, null> => {
        const target: IAutoMovieVector3 = aimed(t).position;
        const angle: IAutoMovieMotionPropLaunchAimAngle = {
          type: "angle",
          point: target,
          elevation: aim.elevation,
          ...(shift === undefined ? {} : { scattered: AutoMovieEngineVector3.add(target, shift) }),
        };
        const velocity: ReturnType<typeof aimHumanCustodyAngle> =
          aimHumanCustodyAngle(point, angle, context.offset + t);
        return velocity.success
          ? { ...velocity, value: { velocity: velocity.value, aim: angle } }
          : velocity;
      };
    }
  }
}
