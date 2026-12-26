import type { ITimed } from "../../leg-solving/ITimed";
import { rootSections } from "../../root-carrying/rootSections";

/** Compare holder reads with one root partition of the same staging. */
export function countRootReads<Value>(
  timed: ITimed,
  run: (input: ITimed) => Value,
): { readonly value: Value; readonly reads: number; readonly once: number } {
  let reads: number = 0;
  const input: ITimed = {
    ...timed,
    holders: timed.holders.map((held) => ({
      ...held,
      get holder(): number {
        ++reads;
        return held.holder;
      },
    })),
  };
  rootSections(input, true);
  const once: number = reads;
  reads = 0;
  const value: Value = run(input);
  return { value, reads, once };
}
