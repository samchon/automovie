import type { ILeadChange } from "./ILeadChange";

/** The part that one of several leaders of a body has in its place. */
export interface ILeadPart {
  /** The part between both changes: 1, or less where several come and go together. */
  readonly part: number;

  /** While it takes over from the one before it, or `null` when none is left. */
  readonly gains: ILeadChange | null;

  /** While it hands over to the one behind it, or `null` when none has begun. */
  readonly yields: ILeadChange | null;
}
