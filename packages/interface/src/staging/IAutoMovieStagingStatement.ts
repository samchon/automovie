import type { IAutoMovieStagingAddition } from "./addition/IAutoMovieStagingAddition";
import type { IAutoMovieStagingBase } from "./base/IAutoMovieStagingBase";
import type { IAutoMovieStagingChange } from "./change/IAutoMovieStagingChange";
import type { IAutoMovieStagingChoice } from "./choice/IAutoMovieStagingChoice";
import type { IAutoMovieStagingCondition } from "./condition/IAutoMovieStagingCondition";
import type { IAutoMovieStagingCoupling } from "./coupling/IAutoMovieStagingCoupling";
import type { IAutoMovieStagingCycle } from "./cycle/IAutoMovieStagingCycle";
import type { IAutoMovieStagingGoal } from "./goal/IAutoMovieStagingGoal";
import type { IAutoMovieStagingGroup } from "./group/IAutoMovieStagingGroup";
import type { IAutoMovieStagingInfluence } from "./influence/IAutoMovieStagingInfluence";
import type { IAutoMovieStagingInstant } from "./instant/IAutoMovieStagingInstant";
import type { IAutoMovieStagingKeys } from "./keys/IAutoMovieStagingKeys";
import type { IAutoMovieStagingManner } from "./manner/IAutoMovieStagingManner";
import type { IAutoMovieStagingMeeting } from "./meeting/IAutoMovieStagingMeeting";
import type { IAutoMovieStagingPath } from "./path/IAutoMovieStagingPath";
import type { IAutoMovieStagingRelation } from "./relation/IAutoMovieStagingRelation";
import type { AutoMovieStagingRank } from "./term/AutoMovieStagingRank";

/**
 * One statement of a staging.
 *
 * The set is closed. Another act or another body needs other values and never
 * another variant.
 */
export type IAutoMovieStagingStatement =
  | IAutoMovieStagingInstant
  | IAutoMovieStagingBase
  | IAutoMovieStagingRelation
  | IAutoMovieStagingCoupling
  | IAutoMovieStagingGoal
  | IAutoMovieStagingPath
  | IAutoMovieStagingKeys
  | IAutoMovieStagingGroup
  | IAutoMovieStagingCycle
  | IAutoMovieStagingInfluence
  | IAutoMovieStagingAddition
  | IAutoMovieStagingManner
  | IAutoMovieStagingMeeting
  | IAutoMovieStagingChange
  | IAutoMovieStagingCondition
  | IAutoMovieStagingChoice;
export namespace IAutoMovieStagingStatement {
  /** What every wish states beside its content. */
  export interface IWish {
    /** Its rank. Absent, the rank that its kind has by default. */
    readonly rank?: AutoMovieStagingRank;

    /**
     * Its part of what is missing among wishes of the same rank, in proportion.
     * Absent, 1.
     *
     * @exclusiveMinimum 0
     */
    readonly weight?: number;
  }
}
