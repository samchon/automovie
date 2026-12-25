import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { ISectionJet1 } from "../../loft/engineLoftSectionNative/ISectionJet1";
import type { IControls } from "./IControls";
import type { ILift } from "./ILift";

/** A station's plane, section controls and optional lift controls. */
export interface IStation {
  /** Basis controls on the basis branch; null on a native station. */
  controls: IControls | null;
  /** Local second-order section generator; null on basis or D1-only stations. */
  native: ((
    phi: number,
  ) => IAutoMovieResult<IAutoMovieLoftSectionJet, IAutoMovieGeometryError, null>) | null;
  /** Local first-order section generator populated when `maxOrder === 1`. */
  native1?: ((
    phi: number,
  ) => IAutoMovieResult<ISectionJet1, IAutoMovieGeometryError, null>) | null;
  /** Plane and its first and second station derivatives. */
  f: number[][];
  /** One byte per filled spline control; absent on the eager path. */
  filled?: Uint8Array;
  /** Lift preparation, independent of phase. */
  lift?: ILift;
}
