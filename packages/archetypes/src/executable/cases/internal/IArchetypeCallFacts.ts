import type { IArchetypeCall } from "./IArchetypeCall";

/** What the source of one public call states about it. */
export interface IArchetypeCallFacts extends IArchetypeCall {
  /**
   * Every choice the call takes, as `<parameter>=<value>` with `true` for a
   * flag, or `default` alone for a call without a choice.
   */
  readonly variants: readonly string[];

  /** Fields of the options object, including positional names when location or id precedes it. */
  readonly parameters: readonly string[];

  /** Distinct units of the dimensions. */
  readonly units: readonly string[];

  /** What the documented seed decides, or `null` where the call takes none. */
  readonly seedLaw: string | null;

  /** Ids of every joint and contact that the returned model may have. */
  readonly affordances: readonly string[];

  /** Whether the author may ask for a detailed drawing of the same body. */
  readonly detailBehavior: "low-and-high" | "low-only" | "none";

  /** Files of this package that name the call: its cases, tests and pictures. */
  readonly internalCallPaths: readonly string[];

  /**
   * Files outside this package that name the call, by the package or folder that
   * uses it.
   */
  readonly uses: Readonly<Record<string, readonly string[]>>;

  /** The internal builder it delegates to, as `<path>#<name>`. */
  readonly sharedBuilder: string | null;

  /** The behaviour that the call documents to its author. */
  readonly expectedBehavior: string;
}
