import type { IHalfMember as IHumanCrowdHalfMember } from "./IHalfMember";

/**
 * A member's half breadth at the shoulders: the shoulder joint's half width
 * plus the upper arm's radius, metres.
 * Parameter member: The member.
 * Returns: The half breadth.
 */
export function half(member: IHumanCrowdHalfMember): number {
  return (
    member.body.measure.shoulderHalfWidth + member.body.measure.upperArmRadius
  );
}
