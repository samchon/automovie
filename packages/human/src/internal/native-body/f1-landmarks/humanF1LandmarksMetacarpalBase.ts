import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

/**
 * The base of the third metacarpal, Wu et al. 2005 4.3.4's proximal landmark of the hand's frame: the reference rig's bind joint
 * `middle_metacarpal_r`, read like the joint table (`FamilyConicSource.load`, native centimetres to the figure's frame), rounded to
 * 0.01 mm. The metacarpal's head is the joint table's `middle1`.
 */
export const humanF1LandmarksMetacarpalBase: AutoMovieVector3Tuple =
  humanF1PlacementPoint("metacarpalBase");
