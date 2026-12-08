import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
} from "@automovie/interface";

/** Geometry prepared from one family declaration for its gap probes. */
export interface IHumanProbeWall {
  /** The declaration supplying the station domain and probe names. */
  readonly family: IAutoMovieHumanConicLoft.IFamily;

  /** The path and its section frames, prepared from the same declaration. */
  readonly axis: IAutoMovieViewAxis.IAxis;

  /** The original conic section at a station in millimetres. */
  readonly section: (station: number) => IAutoMovieViewChain.ISection;

  /** An upper bound on the mean ring phase step at a station, mm. */
  readonly spacing: (station: number) => number;
}
