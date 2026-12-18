import type { MovementReach } from "./MovementReach";

/** One joint's prepared values over its share of a movement. */
export interface IMovementMove {
  /** The moved link. */
  readonly link: string;

  /** Where the movement declares it. */
  readonly path: string;

  /** The film second it begins; minus infinity for one that always ran. */
  readonly start: number;

  /** The film second it settles; infinity for one that never does. */
  readonly end: number;

  /** The second after which it rests, repeats or runs on as it does then. */
  readonly settled: number;

  /** Seconds between its start and its settling at which its law changes. */
  readonly breaks?: readonly number[];

  /** The joint's value at a film second, in its unit. */
  readonly at: (t: number) => number;

  /** The values it passes through. */
  readonly reach: MovementReach;
}
