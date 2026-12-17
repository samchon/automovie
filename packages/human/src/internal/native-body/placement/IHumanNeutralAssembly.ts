import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";

/** Borrowed, immutable source data for one figure in its reference posture. */
export interface IHumanNeutralAssembly {
  /** Segment chain and local landmarks in millimetres. */
  readonly table: IHumanPlacingTable;
  /** Forward kinematics of this exact table's chain, shared across poses. */
  readonly reference: IAutoMovieHumanF1Placement.IFrames;
  /** Registered conic families, keyed by anatomical role. */
  readonly body: IAutoMovieHumanF1.IBody;
  /** Distal families in sewing order with their individual limb assignments. */
  readonly digits: readonly IAutoMovieHumanF1.IDigit[];
  /** Nasal cutter in the same chart as the face. */
  readonly nostril: IAutoMovieHumanConicLoft.IFamily;
  /** Reference host loops in metres and radians. */
  readonly roots: IAutoMovieHumanF1.IRootControls;
  /** Split-seam profile in metres. */
  readonly crotchProfile: IAutoMovieHumanF1.ICrotchProfile;
}
