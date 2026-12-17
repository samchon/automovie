import type { IArchetypeBinding } from "./IArchetypeBinding";

/**
 * One pure kernel over already admitted, immutable data. Keep live reads,
 * diagnostics, opaque callbacks and publication in producer order outside it.
 */
export type IArchetypeOperation<I, O> = {
  [K in keyof O]-?: {
    readonly id: K;
    readonly source: string;
    readonly unit: string;
    readonly frame: string;
    readonly inputs: readonly (keyof I)[];
    readonly dependencies: readonly (keyof O)[];
    /**
     * Prove that rebuilt operands give the same result when every direct
     * input is unchanged. Opt in only for small, immutable operand records
     * worth retaining until demand. Account for all declared dependencies.
     */
    readonly unchanged?: (
      before: IArchetypeBinding<I, O>["read"],
      after: IArchetypeBinding<I, O>["read"],
    ) => boolean;
    readonly evaluate: (
      input: Readonly<I>,
      read: IArchetypeBinding<I, O>["read"]
    ) => O[K];
  };
}[keyof O];
