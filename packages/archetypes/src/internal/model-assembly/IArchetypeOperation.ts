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
    readonly evaluate: (input: Readonly<I>, read: IArchetypeBinding<I, O>["read"]) => O[K];
  };
}[keyof O];
