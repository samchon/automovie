/** The links of a rig that only follow, with the couplings that give them their place. */
export interface IRigFollowers {
  /** Numbers of the links, rising. */
  readonly links: readonly number[];

  /** Numbers of the couplings that hold their coordinates, each behind those that it reads. */
  readonly couplings: readonly number[];
}
