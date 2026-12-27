import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ISitePlace } from "./ISitePlace";

/** A sliding intersection can change shape, even while both outlines stay rigid. */
export interface IMovingContact extends AutoMovieKinematicsMassMovement.IContact {
  /** Bearing and borne outlines at the reading, with their subsequent world displacements. */
  readonly patches?: {
    readonly sites: readonly [ISitePlace, ISitePlace];
    readonly motions: readonly [IAutoMovieResolvedPieces | null, IAutoMovieResolvedPieces | null];
    /** Contact height tolerance in metres. */
    readonly tolerance: number;
  };
}
