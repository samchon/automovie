import type { IAutoMovieConstructionView } from "../../construction/chart/IAutoMovieConstructionView";
import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";
import type { IAutoMovieConstructionPort } from "../../construction/port/IAutoMovieConstructionPort";
import type { IAutoMovieHumanHeadDomeHost } from "./IAutoMovieHumanHeadDomeHost";

/**
 * Original feature geometry, independent material contacts and explicit
 * regional source requests. Runtime construction and admission remain with
 * AutoMovieHumanHeadFeatures in Human.
 */
export namespace IAutoMovieHumanHeadFeatures {
  /**
   * One original part and the metadata its tree join consumes.
   *
   * A data contract acquires no runtime resources; the containing composition
   * owns its records.
   */
  export interface IFeature {
    /** The part's views. */
    part: IAutoMovieViewPart;

    /**
     * Already-authoritative declaration when a downstream path reads this
     * actual part; Composer must preserve it without another conversion.
     */
    view?: IAutoMovieConstructionView;

    /** Merge or subtract a volume, or attach a folded sheet at a closed root. */
    join: "merge" | "diff" |
      Pick<IAutoMovieConstructionPort, "type" | "loop" | "rail" | "count" | "rows">;

    /**
     * Original anatomical or conventional placement anchor, world mm,
     * independent of a derived material contact.
     */
    seed: [number, number, number];

    /**
     * Actual cap contact station, mm; other feature families retain their
     * declared station convention.
     */
    contact: number;

    /** The part's own dimensions the blend width follows, in mm. */
    size: IFeatureSize;

    /** The part it joins: `head.mass`, or another part's chain name. */
    parent: string;

    /**
     * Actual original material source, independently of the cumulative tree
     * parent.
     */
    material?: IAutoMovieViewPart;

    /**
     * Same complete native contact used by a cap's embedding; its placement
     * seed remains separate.
     */
    attachment?: IAutoMovieHumanHeadDomeHost.IHost;

    /**
     * Whether the part lies along its parent, long and thin, as a lip, a lid or
     * a groove. Its curve with the parent then crosses the half planes about
     * one centre twice, so it is traced by its own arclength.
     */
    elongated?: boolean;

    /**
     * Where the engine searches the part's station line for its meeting with
     * the parent (`IAutoMovieConstructionSearchSeed`): the phase and the shares
     * of the station range walked. Absent, it walks phase 0 from the base
     * (share 0) to the apex (share 1), where a dome crosses its parent.
     */
    search?: IFeatureSearch;
  }

  /** A head part's dimensions, mm. */
  export interface IFeatureSize {
    /** The part's height. */
    height: number;
    /** The part's least half extent. */
    halfExtent: number;
  }

  /** The search object of {@link IFeature}. */
  export interface IFeatureSearch {
    /**
     * Section phase in radians, increasing according to the source curve's
     * orientation.
     */
    phase: number;
    /**
     * Start of the seed-search interval as a dimensionless share of the
     * part's station span.
     */
    from: number;
    /**
     * End of the seed-search interval as a dimensionless share of the part's
     * station span.
     */
    to: number;
  }

  /**
   * Explicit top-level regional requests share their actual numeric contact
   * owner.
   */
  export interface IPrepared {
    /**
     * Actual constructor keys in original production order, without building
     * geometry.
     */
    readonly names: readonly string[];

    /**
     * Request only these top-level originals; absence requests the complete
     * top-level set.
     */
    read(names?: readonly string[]): IFeature[];
  }
}
