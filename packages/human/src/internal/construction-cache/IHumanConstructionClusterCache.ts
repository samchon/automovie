import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Caller-owned bounded canonical cluster cache for repeat-edit
 * `AutoMovieHumanF1.constructionFrom` calls (#5146).
 *
 * Every entry is keyed by a lossless canonical value digest of its minimal
 * true geometric inputs (including exact `-0` / `Infinity` / `NaN` bit tags
 * and exact reference tokens for any opaque `family.native` closure object),
 * bounded by per-category LRU eviction, and isolated from caller mutations of
 * returned construction trees or plain mouth payloads.
 */
export interface IHumanConstructionClusterCache {
  /** Compute a canonical lossless key for any plain geometric input graph. */
  keyOf(value: unknown): string;

  /** Read or store a cached bedded digit family. */
  getNail(key: string): IAutoMovieHumanConicLoft.IFamily | undefined;
  setNail(key: string, family: IAutoMovieHumanConicLoft.IFamily): void;

  /** Read or store a cached root-registered digit family. */
  getRootRegister(key: string): IAutoMovieHumanConicLoft.IFamily | undefined;
  setRootRegister(key: string, family: IAutoMovieHumanConicLoft.IFamily): void;

  /** Read or store a cached mirrored twin family. */
  getTwin(key: string): IAutoMovieHumanConicLoft.IFamily | undefined;
  setTwin(key: string, family: IAutoMovieHumanConicLoft.IFamily): void;

  /** Read or store a cached finalized leaf part and optional probe loft. */
  getLeaf(key: string): IHumanConstructionClusterCache.ILeafEntry | undefined;
  setLeaf(key: string, entry: IHumanConstructionClusterCache.ILeafEntry): void;

  /** Read or store a cached finalized trunk view loft. */
  getTrunkLoft(key: string): IAutoMovieViewLoft.IResult | undefined;
  setTrunkLoft(key: string, loft: IAutoMovieViewLoft.IResult): void;

  /**
   * Read a cached mouth-cut result rebound onto `host` with isolated cloned
   * plain port arrays and oral payload, or `undefined` on miss.
   */
  getMouthCut(
    key: string,
    host: IAutoMovieConstructionNode,
  ): IHumanConstructionClusterCache.IMouthCutHit | undefined;

  /**
   * Store a mouth-cut result with its `host` reference detached so prior
   * construction trees are never retained in memory.
   */
  setMouthCut(
    key: string,
    node: IAutoMovieConstructionNode,
    previousHost: IAutoMovieConstructionNode,
    sacPart: IAutoMovieViewPart,
    sacLoft: IAutoMovieViewLoft.IResult | undefined,
    mouth:
      | IAutoMovieHumanMouthConstruction.IOutput
      | { readonly mouth: IAutoMovieHumanOralAnatomy },
  ): void;

  /**
   * Read a cached bilateral eye-cut port chain rebound onto `host` with
   * isolated cloned plain port arrays, or `undefined` on miss.
   */
  getEyeCut(
    key: string,
    host: IAutoMovieConstructionNode,
  ): IHumanConstructionClusterCache.IEyeCutHit | undefined;

  /**
   * Store an eye-cut port chain with its `host` reference detached so prior
   * construction trees are never retained in memory.
   */
  setEyeCut(
    key: string,
    node: IAutoMovieConstructionNode,
    previousHost: IAutoMovieConstructionNode,
    positivePart: IAutoMovieViewPart,
    positiveLoft: IAutoMovieViewLoft.IResult | undefined,
    negativePart: IAutoMovieViewPart,
    negativeLoft: IAutoMovieViewLoft.IResult | undefined,
  ): void;

  /** Drop every retained cluster entry immediately. */
  clear(): void;

  /** Current retained entry counts per bounded category. */
  stats(): IHumanConstructionClusterCache.IStats;
}

/** Nested types for `IHumanConstructionClusterCache`. */
export namespace IHumanConstructionClusterCache {
  /** Cached leaf view part plus profiling summary fields. */
  export interface ILeafEntry {
    readonly part: IAutoMovieViewPart;
    readonly loft: IAutoMovieViewLoft.IResult | null;
    readonly stationsIn: number;
    readonly stationsSwept: number;
    readonly stationsDomed: number;
    readonly stationsOut: number;
    readonly reusedProbePart: boolean;
    readonly reusedProbeLoft: boolean;
  }

  /** Rebound mouth-cut result returned on cache hit. */
  export interface IMouthCutHit {
    readonly node: IAutoMovieConstructionNode;
    readonly sacPart: IAutoMovieViewPart;
    readonly sacLoft: IAutoMovieViewLoft.IResult | undefined;
    readonly mouth:
      | IAutoMovieHumanMouthConstruction.IOutput
      | { readonly mouth: IAutoMovieHumanOralAnatomy };
  }

  /** Rebound bilateral eye-cut result returned on cache hit. */
  export interface IEyeCutHit {
    readonly node: IAutoMovieConstructionNode;
    readonly positivePart: IAutoMovieViewPart;
    readonly positiveLoft: IAutoMovieViewLoft.IResult | undefined;
    readonly negativePart: IAutoMovieViewPart;
    readonly negativeLoft: IAutoMovieViewLoft.IResult | undefined;
  }

  /** Optional per-category capacity limits for bounded LRU retention. */
  export interface IOptions {
    readonly maxLeafEntries?: number;
    readonly maxNailEntries?: number;
    readonly maxRootRegisterEntries?: number;
    readonly maxTwinEntries?: number;
    readonly maxTrunkLoftEntries?: number;
    readonly maxHeadCutEntries?: number;
  }

  /** Current entry counts retained in each bounded category. */
  export interface IStats {
    readonly leaves: number;
    readonly nails: number;
    readonly rootRegisters: number;
    readonly twins: number;
    readonly trunkLofts: number;
    readonly mouthCuts: number;
    readonly eyeCuts: number;
  }
}
