import type { PlainStatement } from "./PlainStatement";

/** A statement that was read and tested, before its moments are bound. */
export interface IWholeStatement {
  /** The statement with its defaults. */
  readonly statement: PlainStatement;

  /** Whether the materials gave its friction. */
  readonly materialFriction: boolean;
}
