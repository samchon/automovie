import type { ILevelContact } from "./ILevelContact";
import type { ILoadRegion } from "./ILoadRegion";

/** What bears the mass at one end of a piece. */
export interface IMassPress {
  /** The contacts that may bear there, at their place of that second. */
  readonly contacts: readonly ILevelContact[];

  /** Where their whole load can press. */
  readonly region: ILoadRegion;

  /** Whether the load goes on over this end without a jump. */
  readonly joined: boolean;
}
