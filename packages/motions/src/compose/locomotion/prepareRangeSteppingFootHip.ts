import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { ISteppingFootSide as ISide } from "./ISteppingFootSide";
import { prepareRangeSteppingFootSide as prepareSide } from "./prepareRangeSteppingFootSide";

/*
 * The stepping leg's hip joint on a posture, world metres.
 */
export function prepareRangeSteppingFootHip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const { hip }: ISide = prepareSide(side);
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (posture) =>
    hip(
      hipsOf(
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
      ),
    );
}
