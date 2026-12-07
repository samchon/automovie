import type { IMember } from "./IMember";

/**
 * The cast's members.
 */
export interface IMembers {
  bearer: IMember;
  borne: IMember;
  second: IMember | undefined;
}
