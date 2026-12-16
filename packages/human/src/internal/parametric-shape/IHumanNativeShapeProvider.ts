import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../generation/body/surface/AutoMovieHumanPathRuns";
import type { IHumanNativeModeACalibration } from "./IHumanNativeModeACalibration";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

/** Calibration and placement laws for one native master topology. */
export interface IHumanNativeShapeProvider {
  readonly calibration: Required<IHumanNativeModeACalibration>;

  /** Bind once per skeletal edit. Only lengths and hip breadth drive the bind. */
  readonly extractSkeleton: (
    fields: IAutoMovieHumanNativeFields,
  ) => IHumanNativeSkeletonRest & {
    /** Optional material points prepared with the chain for family placement. */
    readonly local?: (name: string) => AutoMovieVector3Tuple;
  };

  /** Place each requested family on the same bind, before wall transport. */
  readonly reposeFamily: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    rest: ReturnType<IHumanNativeShapeProvider["extractSkeleton"]>,
    fields: IAutoMovieHumanNativeFields,
  ) => IAutoMovieHumanConicLoft.IFamily;

  /** Map reference trunk stations to placed distances in millimetres. */
  readonly trunkMap: (
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    crown: AutoMovieVector3Tuple,
  ) => AutoMovieHumanPathRuns.IMap;

  /** Invert the same map for head attachment transport. */
  readonly trunkPreimage: (
    map: AutoMovieHumanPathRuns.IMap,
    distance: number,
  ) => number;
}
