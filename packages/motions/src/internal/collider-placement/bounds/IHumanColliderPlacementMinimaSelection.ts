/**
 * Actual copied name membership; callers cannot supply the numerical group
 * lists.
 */
export interface IHumanColliderPlacementMinimaSelection {
  /**
   * Number of groups, including empty groups.
   */
  count: number;

  /**
   * Original ascending group indices by the bone's index; absent at a bone no
   * group selects.
   */
  membership: readonly (readonly number[] | undefined)[];
}
