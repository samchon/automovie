import type { IReadSource } from "./IReadSource";

/** What a statement reads, before the way between its links is walked. */
export interface IStatementSources {
  /** What it compares. The links of two of these are not compared with each other. */
  readonly compared: IReadSource[];

  /** What it only names, because its law is a force and no place. */
  readonly named: IReadSource[];

  /** The part that goes to a target, or `null` when no side goes to the other. */
  moved: IReadSource | null;

  /** What it lets move: all that it compares, the part in `moved` or nothing. */
  lets: "all" | "moved" | "none";

  /** Numbers of other statements that it reads by name. */
  readonly statements: Set<number>;

  /** Numbers of the bodies whose loose parts it reads. */
  readonly loose: Set<number>;

  /** Numbers of the bodies whose mass it reads. */
  readonly masses: Set<number>;

  /** Numbers of the bodies of which it reads what they carry. */
  readonly carried: Set<number>;
}
