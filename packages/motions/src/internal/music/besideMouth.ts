import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/**
 * A place at the lips, or some metres straight ahead of them, that goes and turns with the head.
 *
 * `facing` is read in the axes of the head: +Z the way the face looks, +Y to the crown and
 * +X to the performer's left.
 */
export function besideMouth(props: {
  readonly facing: IAutoMovieMotionFrameTargetProportional.IFacing;
  readonly ahead?: number;
}): IAutoMovieMotionFrameTargetProportional {
  const { facing, ahead }: typeof props = props;
  const from: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };
  return {
    type: "proportional",
    of: { type: "link", link: "head" },
    axes: "of",
    x: { from },
    y: { from },
    z: { from, ...(ahead === undefined ? {} : { metres: ahead }) },
    facing,
  };
}
