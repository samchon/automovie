import type { IPartPlace } from "./IPartPlace";

/** An opening of a member out of which a liquid runs and falls. */
export interface IPartOutlet extends Omit<IPartPlace, "accepts"> {
  /** The member that it is in. Absent, `body`. */
  readonly on?: string;

  /** The channel that opens it, a share of `flow`. */
  readonly by: string;

  /** The greatest flow, cubic metres each second. */
  readonly flow: number;

  /** The speed at which the liquid leaves, metres each second. */
  readonly speed: number;

  /** How far it falls below the opening, metres. */
  readonly falls: number;

  /** The liquid. */
  readonly material: string;
}
