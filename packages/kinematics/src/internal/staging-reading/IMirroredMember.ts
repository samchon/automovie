/**
 * The image of what a tie names. Its value is `factor` times the value plus `offset`.
 *
 * @template Member How a member is named.
 */
export interface IMirroredMember<Member> {
  /** The image. */
  readonly member: Member;

  /** Factor on the value, not 0. */
  readonly factor: number;

  /** What is added to the value. */
  readonly offset: number;
}
