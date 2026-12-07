import type { ArchetypeTowingSupport } from "./ArchetypeTowingSupport";

/**
 * A producer's support given untagged, as the producer's towing geometry
 * returns it. Its own `kind` selects the `singleAxle` or `fixedGround` mode,
 * so it admits no separate front axle or authored ground.
 */
export interface IArchetypeTowingDeclaredOptions<Id extends string> {
  /** Not admitted: the support's `kind` selects the mode. */
  type?: never;

  /** Not admitted: a two-axle support declares its own front axle. */
  front?: never;

  /** The producer's declared support. */
  support: ArchetypeTowingSupport<Id>;

  /** Not admitted in this mode. */
  ground?: never;
}
