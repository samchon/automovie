import type { ArchetypeMigrationOwner } from "./ArchetypeMigrationOwner";
import type { IArchetypeCallFacts } from "./IArchetypeCallFacts";

/**
 * What becomes of one public call of the baseline.
 *
 * Its facts are those of the baseline, so an entry stays valid after its source
 * and the registry that listed it are gone.
 */
export type IArchetypeMigrationEntry =
  | IArchetypeMigrationEntry.IKept
  | IArchetypeMigrationEntry.IRetired;

export namespace IArchetypeMigrationEntry {
  /** What both outcomes state. */
  export interface IBase extends Omit<IArchetypeCallFacts, "affordances"> {
    /** Affordances that a body, matter or another thing touches or passes. */
    readonly contactNames: readonly string[];

    /** Affordances that move the model: its joints and the bends that they lead. */
    readonly controlNames: readonly string[];

    /**
     * Kinds of joint the built models have, `endless` for a joint without a stop,
     * and the other declared lists that move or break them.
     */
    readonly specialMotion: readonly string[];

    /**
     * Package that owns what the call declares: `archetypes` for a thing,
     * `environments` for a place. Its folder does not decide this, because a
     * ride's car is a thing beside the track that is a place.
     */
    readonly package: "archetypes" | "environments";

    /** Issue that replaces the call. */
    readonly owner: ArchetypeMigrationOwner;

    /** Why the call has this outcome. */
    readonly reason: string;

    /**
     * Why `detail: "high"` draws the same surface as `detail: "low"`, when no
     * finer geometric detail exists for this family. Where that holds for some of
     * its choices alone, the reason of each as `<input>=<value>`, and of the call
     * that states no such input as `default`.
     */
    readonly sameDetailReason?: string | Readonly<Record<string, string>>;
  }

  /** A call whose variants and uses survive under a destination. */
  export interface IKept extends IBase {
    /** `consolidated` where another public call reaches the same destination. */
    readonly classification: "replaced" | "consolidated";

    /** Key of the destination that preserves its variants and uses. */
    readonly target: string;
  }

  /** A call that nothing replaces. */
  export interface IRetired extends IBase {
    readonly classification: "retired";

    /** No destination. */
    readonly target: null;
  }
}
