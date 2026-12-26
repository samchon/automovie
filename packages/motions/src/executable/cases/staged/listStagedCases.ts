import { readdirSync } from "node:fs";

import type { IStagedCase } from "./IStagedCase";

/**
 * Every use of the acts, family after family.
 *
 * A family is a file `<family>Cases.ts` of this folder that exports a function of the same name.
 */
export async function listStagedCases(): Promise<readonly IStagedCase[]> {
  return (await Promise.all(listStagedCases.families().map(listStagedCases.family))).flat();
}
export namespace listStagedCases {
  /** All staged case family names in deterministic lexicographic order. */
  export function families(): readonly string[] {
    return readdirSync(__dirname)
      .flatMap((file) => /^(\w+)Cases\.ts$/.exec(file)?.[1] ?? [])
      .filter((family) => family !== "listStaged")
      .sort();
  }

  /** The cases of one family in their order. */
  export async function family(name: string): Promise<readonly IStagedCase[]> {
    const exported: Readonly<Record<string, () => readonly IStagedCase[]>> = await import(`./${name}Cases.ts`);
    return exported[`${name}Cases`]!();
  }
}
