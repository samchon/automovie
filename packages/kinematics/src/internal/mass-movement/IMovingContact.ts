import type { IAutoMovieResolvedPieces, IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ISitePlace } from "./ISitePlace";
import type { ISurfaceShapes } from "./listSurfaceShapes";

/** A moving intersection can change shape, even while both outlines stay rigid. */
export interface IMovingContact extends AutoMovieKinematicsMassMovement.IContact {
  /** Bearing and borne outlines at the reading, with their subsequent world displacements. */
  readonly patches?: {
    /** Non-enumerable preparation for one movement or reserve request. */
    readonly surfaces?: ISurfaceShapes;
    readonly sites: readonly [ISitePlace, ISitePlace];
    readonly motions: readonly [IAutoMovieResolvedPieces | null, IAutoMovieResolvedPieces | null];
    /** At the anchor the pair has no intersection. Its point is only a diagnostic fallback. */
    readonly separatedAtAnchor?: true;
    /** The borne face turns about a point fixed in the bearer. */
    readonly pinned?: boolean;
    /** The relation axes that still constrain a moving pair of patches. */
    readonly placement?: IMovingContact.IPlacement;
    /** Contact height tolerance in metres. */
    readonly tolerance: number;
  };
}

export namespace IMovingContact {
  /** The actual frames at the reading and the directions fixed by the relation. */
  export interface IPlacement {
    readonly bearing: IAutoMovieRigidTransform;
    readonly borne: IAutoMovieRigidTransform;
    readonly offset: IAutoMovieRigidTransform;
    readonly facing: IAutoMovieRigidTransform;
    readonly reversed: boolean;
    readonly held: readonly (number | null)[];
  }
}
