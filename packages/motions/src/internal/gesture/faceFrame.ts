import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A frame on the skin of the face in the directions of the head, for a touch whose
 * turn matters: a finger held upright on the lips, a pinch from both sides.
 *
 * The site of the skin gives only the place. Its own axes follow the skin, which
 * may leave the upright of the face unsaid.
 *
 * @param region The place on the face.
 * @param normal Where the touched skin faces, on the head's heading: `x` left, `y`
 *   up and `z` ahead.
 * @param along The direction the touching finger lies along.
 * @param aside Metres to the performer's left of the place, or a share of the way
 *   across the face from it to another region; none when absent.
 * @returns The frame, which moves with the head.
 */
export function faceFrame(
  region: AutoMovieHumanoidRegion,
  normal: IAutoMovieVector3,
  along: IAutoMovieVector3,
  aside?: number | faceFrame.IAside,
): IAutoMovieMotionFrameTargetProportional {
  const from = { type: "site", site: region } as const;
  return {
    type: "proportional",
    of: { type: "link", link: "head" },
    axes: "heading",
    x: typeof aside === "object"
      ? {
          from: {
            type: "between",
            a: from,
            b: { type: "site", site: aside.toward },
            share: aside.share,
          },
        }
      : { from, ...(aside === undefined ? {} : { metres: aside }) },
    y: { from },
    z: { from },
    facing: { y: normal, z: along },
  };
}

/** Companion types of {@link faceFrame}. */
export namespace faceFrame {
  /** A way across the face that fits every face. */
  export interface IAside {
    /** The region it goes toward. */
    readonly toward: AutoMovieHumanoidRegion;

    /**
     * The share of the breadth between the two regions.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;
  }
}
