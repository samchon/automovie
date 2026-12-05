import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { HandheldDeviceSmallGripsContact } from "./HandheldDeviceSmallGripsContact";

/**
 * Make rear grip frames for the phone and remote.
 *
 * @param width Case width in metres.
 * @param height Case height in metres.
 * @param depth Case thickness in metres, used as the hand aperture.
 * @returns A power grip at 40 percent height and lateral pinch 0.02 metres
 *   above the bottom.
 */
export function smallGripsHandheldDevice(
  width: number,
  height: number,
  depth: number,
): (IAutoMovieAffordance & { id: HandheldDeviceSmallGripsContact })[] {
  return [
    {
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height * 0.4, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: depth,
      length: height * 0.6,
    },
    {
      id: "pinch",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0.02, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "lateral",
      aperture: depth,
      length: width,
    },
  ];
}
