import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import { HUMAN_SOMA_JOINTS } from "./HUMAN_SOMA_JOINTS";

/**
 * Place the joints a figure does not measure where SOMA-X's template has them.
 *
 * SOMA-X fits its template skeleton to a new shape by carrying each joint with
 * a radial basis interpolant of linear kernel and affine part
 * (NVlabs/SOMA-X 01ab5b5, `soma/geometry/skeleton_transfer.py`,
 * `SkeletonTransfer.fit_joint_positions`). The interpolant here is the same
 * one. SOMA-X pins it to the skin vertices around each joint. No vertex of
 * the figure's skin answers to one of the template, so this one is pinned to
 * the figure's measured joints.
 *
 * @param measured The figure's measured rest joints, metres, right-handed +X
 *   forward, +Y up and +Z anatomical right.
 * @returns A reader of one template joint's place in the figure. A measured
 *   joint keeps its own place.
 */
export function placeHumanTemplateJoints(
  measured: ReadonlyMap<AutoMovieHumanoidBone, AutoMovieVector3Tuple>,
): (bone: AutoMovieHumanoidBone) => AutoMovieVector3Tuple {
  const from: AutoMovieVector3Tuple[] = [];
  const to: AutoMovieVector3Tuple[] = [];
  for (const [bone, place] of measured) {
    const origin: AutoMovieVector3Tuple | undefined = HUMAN_SOMA_JOINTS[bone];
    if (origin === undefined) continue;
    from.push(origin);
    to.push(place);
  }
  const spline: IHumanThinPlateSpline = prepareHumanThinPlateSpline(from, to);
  return (bone: AutoMovieHumanoidBone): AutoMovieVector3Tuple => {
    const known: AutoMovieVector3Tuple | undefined = measured.get(bone);
    if (known !== undefined) return [...known];
    const origin: AutoMovieVector3Tuple | undefined = HUMAN_SOMA_JOINTS[bone];
    if (origin === undefined)
      throw new Error(`The template has no joint for ${bone}`);
    const [x, y, z]: number[] = spline.map(origin, [0, 0, 0]);
    return [x!, y!, z!];
  };
}
