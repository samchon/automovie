import type { IHalfMemberBody as IHumanCrowdHalfMemberBody } from "./IHalfMemberBody";

/**
 * What a member's half breadth reads of it.
 */
export interface IHalfMember {
  /**
   * The member's shoulder half width and upper arm radius.
   */
  body: IHumanCrowdHalfMemberBody;
}
