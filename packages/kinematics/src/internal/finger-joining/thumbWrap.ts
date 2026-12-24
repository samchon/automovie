import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJoiningDigit } from "./IJoiningDigit";
import { linkPose } from "./linkPose";

/**
 * The way of a thumb round what lies in the palm: the web opens in the plane of
 * the palm, the thumb rises out of that plane, then it closes across the palm.
 *
 * Which ends of the swing and of the turn of its base are the closed ones is
 * read off the hand: at them the bent thumb's tip comes nearest to the middle
 * finger's knuckle, which holds on either side of the body.
 */
export function thumbWrap(
  digit: IJoiningDigit,
  knuckle: IAutoMovieVector3,
): readonly (readonly IAutoMovieJointPose[])[] {
  const { links, place } = digit;
  const [base, ...rest] = links;
  const pose = (
    flexion: number,
    abduction: number,
    twist: number,
    bent: boolean,
  ): readonly IAutoMovieJointPose[] =>
    [
      linkPose(base!, flexion, abduction, twist),
      ...rest.map((link) => linkPose(link, bent ? link.flexion.max : 0)),
    ];
  const { flexion, abduction, twist } = base!;
  const closed = [abduction.min, abduction.max].flatMap((swing) => [twist.min, twist.max].map((
    turn,
  ) => {
    const [, tip] = place(pose(flexion.max, swing, turn, true)).at(-1)!;
    return { swing, turn, far: V.distance(tip, knuckle) };
  })).reduce((best, item) => item.far < best.far ? item : best);
  const open: number = abduction.min + abduction.max - closed.swing;
  return [
    pose(flexion.min, open, closed.turn, false),
    pose(flexion.max, open, closed.turn, false),
    pose(flexion.max, closed.swing, closed.turn, true),
  ];
}
