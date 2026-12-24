/** Hairs that lie together from their roots to their tips. */
export interface IHumanHairGroup {
  /** Hairs of the group. */
  readonly members: readonly number[];

  /** The member nearest to their mean, whose way the group follows. */
  readonly leader: number;
}
