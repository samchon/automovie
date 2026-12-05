import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCustody, IAutoMovieVector3, IAutoMovieRigidTransform, IAutoMovieMotionPropLaunchAimAngle } from "@automovie/interface";
import { aimHumanCustodyAngle } from "../prop-custody/aimHumanCustodyAngle";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";

import type { IPlannedAim } from "./IPlannedAim";
import { shifted } from "./shifted";
import { ballistic } from "./ballistic";

/** Solve target, angle and velocity aims for either a release or an impact. */
export function prepareAimed(
  context: IAutoMovieMotionHumanActionContext,
  aim: Exclude<IAutoMovieMotionHumanCustody.IStrikeAim, { type: "deflect" }>,
): (
  t: number,
  point: IAutoMovieVector3,
  shift?: IAutoMovieVector3,
) => IPlannedAim {
  switch (aim.type) {
    case "velocity":
      return (): IPlannedAim => ({ velocity: { ...aim.velocity } });
    case "target": {
      const target: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IPlannedAim => {
        const arrival: IAutoMovieVector3 = target(t + aim.duration).position;
        const goal: IAutoMovieVector3 = shift === undefined
          ? arrival
          : shifted(arrival, shift);
        return {
          velocity: ballistic(point, goal, aim.duration),
          aim: { point: goal, duration: aim.duration },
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
      ): IPlannedAim => {
        const target: IAutoMovieVector3 = aimed(t).position;
        const angle: IAutoMovieMotionPropLaunchAimAngle = {
          type: "angle",
          point: target,
          elevation: aim.elevation,
          ...(shift === undefined ? {} : { scattered: shifted(target, shift) }),
        };
        return { velocity: aimHumanCustodyAngle(point, angle), aim: angle };
      };
    }
  }
}
