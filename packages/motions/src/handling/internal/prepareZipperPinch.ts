import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanPinch } from "../../posture/internal/HumanPinch";

/*
 * The precision pinch's seed on the neutral wrist for a tab of the stated
 * thickness: the thumb and index pads opposed along one axis, the thickness
 * apart (`HumanPinch.seed`). The axis and the midpoint are wrist-relative, so
 * the zip law turns the axis onto the tab and the pads, asked on its faces
 * with their normals, are the seed's own pose.
 */
export function prepareZipperPinch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  thickness: number,
): IAutoMovieZipperPinch {
  const seed: HumanPinch.ISeed = HumanPinch.seed(body, side, thickness);
  return { joints: seed.joints, contact: seed.contact, normal: seed.axis };
}

/*
 * A neutral-wrist seed for an opposed thumb and index, with wrist-relative
 * geometry.
 */
interface IAutoMovieZipperPinch {
  /*
   * Clinical joint degrees for the complete hand at the fitted pinch.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];
  /*
   * The midpoint of the two pads relative to the neutral wrist, metres.
   */
  contact: IAutoMovieVector3;
  /*
   * The neutral-wrist opposition axis, from the index pad to the thumb pad.
   */
  normal: IAutoMovieVector3;
}