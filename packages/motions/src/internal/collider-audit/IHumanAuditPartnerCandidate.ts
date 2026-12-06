/**
 * Two people whose boxes of bounding spheres meet at some audit sample.
 */
export interface IHumanAuditPartnerCandidate {
  /** The first person's index, the lesser. */
  one: number;

  /** The second person's index. */
  other: number;

  /** Per sample, 1 where their boxes meet. */
  meets: Uint8Array;
}
