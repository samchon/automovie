import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IAutoMovieHumanF1Engineering } from "../f1-contracts/IAutoMovieHumanF1Engineering";
import { humanF1NativeTapeRead } from "../f1-native-tape/humanF1NativeTapeRead";

/** Read F1 native source tapes. */
export namespace AutoMovieHumanF1NativeTape {
  /**
   * Finite source tapes for the F1 engineering constraint owner, without a loft or final mesh.
   * The trunk rings read the full native source of the bare wall, every relief excluded, and the convex hull
   * bridges every cleft, as a taut tape does (ISO 8559-1 girths are taken over the skin). The breast cap is read
   * through NativeProfile's planar conics; it carries no relief. Bust uses the most anterior retained sampled cap
   * point's horizontal plane and actual native curve-plane crossings. Other tapes use their declared material
   * planes, including the qualified neck-skin proxy rather than claiming an unavailable infrathyroid plane.
   * The optional report counts actual native source preparations, point calls
   * and latest-station cache misses under valid source queries, with wall time.
   */
  export function read(
    parts: IReadParts,
    revision: string,
    phases: number,
    report?: (counts: IReadReportCounts) => void,
  ): IAutoMovieHumanF1Engineering.IReading {
    return humanF1NativeTapeRead(parts, revision, phases, report);
  }

  /** The `parts` argument of `read`. */
  export interface IReadParts {
    /** The trunk part whose bare wall the rings read. */
    trunk: IAutoMovieViewPart;

    /** The breast part whose cap the bust reads. */
    breast: IAutoMovieViewPart;
  }

  /** The `counts` argument of the `report` argument of `read`. */
  export interface IReadReportCounts {
    /** Native source preparations, one per part read. */
    sourcePreparations: number;

    /** Native point evaluations. */
    pointCalls: number;

    /** Point evaluations at a station other than the latest one. */
    stationPreparations: number;

    /** Milliseconds the reading took, by `performance.now()`. */
    elapsedMs: number;
  }
}
