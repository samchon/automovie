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

/**
 * Construct closed conic eye-globe lofts seated in neutral gaze. When `side` is
 * omitted, both `"eye.globe"` (+Z) and `"eye.globe.mirror"` (-Z) are emitted;
 * passing `1` or `-1` builds only that single side.
 */
export function buildHumanEyeGlobes(
  placed: Pick<IHumanEyePlacement, "frames">,
  params: IHumanEyeConstructionParams,
  side?: 1 | -1,
): IAutoMovieViewPart[] {
  const gaze: IAutoMovieHumanSegmentFrame = humanEyeGazeFrame(placed);
  const shape: IHumanEyeGlobeSection[] = humanEyeGlobeProfile(params).sections;
  if (side === 1)
    return [humanEyeLoft("eye.globe", gaze, gaze.origin, 1, shape)];
  if (side === -1)
    return [humanEyeLoft("eye.globe.mirror", gaze, gaze.origin, -1, shape)];
  return [
    humanEyeLoft("eye.globe", gaze, gaze.origin, 1, shape),
    humanEyeLoft("eye.globe.mirror", gaze, gaze.origin, -1, shape),
  ];
}
