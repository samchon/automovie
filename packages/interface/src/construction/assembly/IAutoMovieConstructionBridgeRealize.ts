import type { IAutoMovieConstructionContinuation } from "../join/IAutoMovieConstructionContinuation";

/** The continuation node that the full-ring bridge realizes. */
export namespace IAutoMovieConstructionBridgeRealize {
  /**
   * A continuation with a `band`, which joins the host's open end to the
   * part's ring at `rail` by one band around the whole ring.
   *
   * Use it when two faces have sections of different orders, so neither takes
   * the other's. The band is a split band with one stretch and no seam. Its
   * start ribbon is the host's 2-jet out of its end. Its end ribbon is the
   * part's 2-jet at the rail toward its kept side. Both are scaled by the
   * strip's common factor. Periodic interpolation between columns does not
   * certify G2 continuity along the whole boundary.
   *
   * The ring's vertices are the host's end cycle and the band's start cycle.
   * The rail's vertices are the band's end cycle and the part's rail cycle.
   * Each segment names the face across it.
   *
   * The node must stay unchanged during realization. Host failures are reported
   * before the part checkpoint. A later admission failure restores appended
   * geometry and reports the node. A foreign exception restores it and
   * propagates.
   */
  export interface INode extends IAutoMovieConstructionContinuation {
    /**
     * Whole-ring strip specification. Its `rail` is a metre offset from the
     * selected part end, directed into the kept side.
     */
    band: IAutoMovieConstructionContinuation.IBand;
  }
}
