import type { IAutoMovieRigSolid } from "@automovie/interface";

/**
 * Solids of one link that no statement and no relation of the rig tells apart.
 *
 * They are all solids of the link, unless one of these names a single one.
 */
export interface ISolidUnit {
  readonly body: number;
  readonly link: number;

  /** Exclusive pickup second of a static placement, absent for permanent solids. */
  readonly until?: number;

  /** This unit covers only part of its link. A distance reported for the link need not be its own. */
  readonly split?: true;

  /** Numbers of the solids in the order of the rig. */
  readonly numbers: readonly number[];
  readonly solids: readonly IAutoMovieRigSolid[];
}
