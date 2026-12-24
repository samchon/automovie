/**
 * The forward optical flow written beside a film's control channels: for each
 * output frame but the last, how far in pixels the surface point each pixel
 * centre shows moves by the next frame, through the same camera as the film.
 *
 * Each flow frame is three files:
 *
 * - `frame_<i>.flow.flo`: the Middlebury `.flo` format, as RAFT's
 *   `frame_utils.writeFlow` writes it: the float32 tag `202021.25`, the int32
 *   width and height, then per pixel from the top-left the float32 pair
 *   `x` right and `y` down, all little-endian. Both components are `1e10`
 *   where the flow is unknown, which a reader recognizes as any component
 *   above `1e9` (`UNKNOWN_FLOW_THRESH` of the format's `flowIO.h`).
 * - `frame_<i>.flow-valid.png`: 8-bit RGB, white where the flow is known and
 *   black where it is unknown.
 * - `frame_<i>.flow.png`: the known flow on the Middlebury colour wheel as
 *   RAFT's `flow_viz.flow_to_image` draws it, normalized by that frame's
 *   largest known motion; unknown pixels are black.
 *
 * Both frames are drawn with the shaders of the film, so whatever bends a
 * surface moves its flow too. Unknown flow is never filled. It covers a pixel
 * that shows nothing, a surface or a copy that the next frame does not have or
 * whose triangles change, a point that leaves the view or turns away, a point
 * the next frame hides, and every pixel across a cut.
 */
export interface IAutoMovieControlRecordFlow {
  /** FFmpeg-style input patterns of the three files, relative to the record. */
  inputPattern: IAutoMovieControlRecordFlow.IFiles;

  /** Flow frames written, one fewer than the film's frames. */
  frameCount: number;

  /**
   * SHA-256 of the frames' `.flo` digests, each followed by a line feed, in
   * index order.
   */
  sequenceSha256: string;

  /** One entry per flow frame, in index order. */
  frames: IAutoMovieControlRecordFlow.IFrame[];
}

/** Companion types of the flow record. */
export namespace IAutoMovieControlRecordFlow {
  /** One value per file of a flow frame. */
  export interface IFiles {
    /** The `.flo` flow. */
    flow: string;

    /** The validity picture. */
    valid: string;

    /** The colour-wheel picture. */
    color: string;
  }

  /** One written flow frame. */
  export interface IFrame {
    /** The output frame the flow starts from. */
    index: number;

    /** That frame's film second. */
    seconds: number;

    /** The next output frame's film second, where the flow ends. */
    next: number;

    /** Pixels whose flow is known. */
    known: number;

    /** SHA-256 of each file's bytes. */
    sha256: IFiles;
  }
}
