import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { humanEyeGazeFrame } from "./humanEyeGazeFrame";
import { humanEyeGlobeProfile } from "./humanEyeGlobeProfile";
import { humanEyeLoft } from "./humanEyeLoft";

/** Construct both closed conic eye-globe lofts seated in neutral gaze. */
export function buildHumanEyeGlobes(
  placed: Pick<IHumanEyePlacement, "frames">,
  params: IHumanEyeConstructionParams,
): IAutoMovieViewPart[] {
  const gaze: IAutoMovieHumanSegmentFrame = humanEyeGazeFrame(placed);
  const shape: IHumanEyeGlobeSection[] = humanEyeGlobeProfile(params).sections;
  return [
    humanEyeLoft("eye.globe", gaze, gaze.origin, 1, shape),
    humanEyeLoft("eye.globe.mirror", gaze, gaze.origin, -1, shape),
  ];
}
