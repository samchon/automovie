import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionPropLaunchAimAngle,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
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
      const target: ReturnType<typeof prepareReferenceFrameAt> =
        prepareReferenceFrameAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IAutoMovieResult<IPlannedAim, IAutoMovieMotionError, null> => {
        const frame: ReturnType<typeof target> = target(t + aim.duration);
        if (!frame.success) return frame;
        const arrival: IAutoMovieVector3 = frame.value.position;
        const goal: IAutoMovieVector3 = shift === undefined
          ? arrival
          : AutoMovieCoreVector3.add(arrival, shift);
        return {
          ...frame,
          value: {
            velocity: ballistic(point, goal, aim.duration),
            aim: { point: goal, duration: aim.duration },
          },
        };
      };
    }
    case "angle": {
      const aimed: ReturnType<typeof prepareReferenceFrameAt> =
        prepareReferenceFrameAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IAutoMovieResult<IPlannedAim, IAutoMovieMotionError, null> => {
        const frame: ReturnType<typeof aimed> = aimed(t);
        if (!frame.success) return frame;
        const target: IAutoMovieVector3 = frame.value.position;
        if (typeof aim.elevation !== "number")
          return refuseHumanMotion({
            kind: "parameter",
            axis: "aim.elevation",
            value: aim.elevation,
            reason: "the launch angle needs a resolved elevation",
            fix: "give the elevation in degrees",
          }, context.offset + t);
        const angle: IAutoMovieMotionPropLaunchAimAngle = {
          type: "angle",
          point: target,
          elevation: aim.elevation,
          ...(shift === undefined ? {} : { scattered: AutoMovieCoreVector3.add(target, shift) }),
        };
        const velocity: ReturnType<typeof aimHumanCustodyAngle> =
          aimHumanCustodyAngle(point, angle, context.offset + t);
        return withContactWarnings(
          velocity.success
            ? { ...velocity, value: { velocity: velocity.value, aim: angle } }
            : velocity,
          frame,
        );
      };
    }
  }
}
