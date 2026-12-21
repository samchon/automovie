import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Follow a face region with the selected hand. */
export interface IAutoMovieMotionHumanPartReachFace<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "reachFace";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IFace<Instant>, "phases" | "contact"> & {
    /** The hand frame that approaches the region or carries the prop. */
    readonly surface: "indexTip" | "palm" | "grip";
    /** Whether the hand itself bears on the region during the dwell. */
    readonly bearing: boolean;
    /** Oppose the working site's outward normal to the region normal. */
    readonly oppose: boolean;
  };
}
