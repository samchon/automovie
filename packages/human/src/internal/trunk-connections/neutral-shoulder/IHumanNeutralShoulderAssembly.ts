import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** Minimal body assembly view required to solve neutral shoulder abduction clearance. */
export interface IHumanNeutralShoulderAssembly {
  /** Anatomical segment frames keyed by segment name (`pelvis`, `thorax`, `humerus`, `forearm`, `femur`). */
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  /** Continuous trunk, arm, hand, and leg conic families. */
  readonly body: {
    readonly trunk: IAutoMovieHumanConicLoft.IFamily;
    readonly arm: IAutoMovieHumanConicLoft.IFamily;
    readonly hand: IAutoMovieHumanConicLoft.IFamily;
    readonly leg: IAutoMovieHumanConicLoft.IFamily;
  };
  /** Digit families tagged by owning limb (`"arm" | "leg"`). */
  readonly digits: readonly {
    readonly limb: "arm" | "leg";
    readonly family: IAutoMovieHumanConicLoft.IFamily;
  }[];
}
