import type { IArchetypeTowingLevelOptions } from "./IArchetypeTowingLevelOptions";
import type { IArchetypeTowingSingleAxleOptions } from "./IArchetypeTowingSingleAxleOptions";
import type { IArchetypeTowingTerrainOptions } from "./IArchetypeTowingTerrainOptions";
import type { IArchetypeTowingFixedGroundOptions } from "./IArchetypeTowingFixedGroundOptions";
import type { IArchetypeTowingAxleOptions } from "./IArchetypeTowingAxleOptions";
import type { IArchetypeTowingDeclaredOptions } from "./IArchetypeTowingDeclaredOptions";

/**
 * The support options of a towed ride: an optional explicit axle, plus one
 * support mode. Each mode admits only the fields it reads, and an optional
 * `type` names it.
 *
 * - `level`: no producer support. The coupling height never changes.
 * - `singleAxle`: one axle; the body pitches to keep the coupling on the hitch
 *   over the trajectory's ground.
 * - `terrain`: one axle over the ground that `ground` reads.
 * - `fixedGround`: two axles that both stay on the ground, with an optional
 *   drawbar hinge.
 * - An untagged producer support, whose own `kind` selects `singleAxle` or
 *   `fixedGround`.
 */
export type IArchetypeTowingOptions<Id extends string> = IArchetypeTowingAxleOptions &
  (
    | IArchetypeTowingLevelOptions<Id>
    | IArchetypeTowingSingleAxleOptions
    | IArchetypeTowingTerrainOptions
    | IArchetypeTowingFixedGroundOptions<Id>
    | IArchetypeTowingDeclaredOptions<Id>
  );

