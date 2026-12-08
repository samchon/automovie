import type {
  IAutoMovieHumanF1Engineering,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanF1NativeTapeRead } from "../internal/native-body/f1-native-tape/humanF1NativeTapeRead";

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
   *
   * @evidence contracts/development/implementation.md#principled-implementation Existing native point owners, bracketed plane intersections and convexHull2D construct a taut-source hull; finite angular/apex samples are an explicit numerical observation, not a continuous contour certificate.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One native preparation per supplied trunk/breast serves every point and all five tape readings.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Reads no reference, completed part or mesh; reliefs and bands stay excluded, and missing crossings/native values are not filled with zeros.
   * @evidence contracts/development/common.md#meaningful-documentation Names physical mm, bare-source scope, material/plane definitions and finite-sampling limits.
   * @evidence contracts/development/implementation.md#efficient-algorithms O(N*P) apex/plane samples and bounded existing bracket solves precede O(K log K) hulls; N=64 longitudinal samples and P is the explicit angular count.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Each immutable native source preparation and its latest-station conic are reused across the reading; the caller supplies the actual source revision.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources All preparations and bounded point arrays have call lifetime; only physical scalar tape readings survive.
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
