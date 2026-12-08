import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameToWorld } from "../../kinematics/segment-frame/humanSegmentFrameToWorld";
import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { humanEyeGazeFrame } from "./humanEyeGazeFrame";
import { humanEyeGlobeProfile } from "./humanEyeGlobeProfile";

/** Positive-side corneal apex and anterior chamber datum in the assembly frame, mm. */
export function readHumanEyeChamberLandmarks(
  placed: Pick<IHumanEyePlacement, "frames">,
  params: IHumanEyeConstructionParams,
): readonly [apex: AutoMovieVector3Tuple, lens: AutoMovieVector3Tuple] {
  const gaze: IAutoMovieHumanSegmentFrame = humanEyeGazeFrame(placed);
  const profile: ReturnType<typeof humanEyeGlobeProfile> =
    humanEyeGlobeProfile(params);
  return [
    humanSegmentFrameToWorld(gaze, [profile.cornealApexMm, 0, 0]),
    humanSegmentFrameToWorld(gaze, [profile.chamberDatumMm, 0, 0]),
  ];
}
