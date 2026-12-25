import { readdirSync } from "node:fs";

import type { IStagedCase } from "./IStagedCase";

/**
 * Every use of the acts, family after family.
 *
 * A family is a file `<family>Cases.ts` of this folder that exports a function of the same name.
 */
export async function listStagedCases(): Promise<readonly IStagedCase[]> {
  const families: readonly string[] = readdirSync(__dirname)
    .flatMap((file) => /^(\w+)Cases\.ts$/.exec(file)?.[1] ?? [])
    .filter((family) => family !== "listStaged");
  const listed: readonly (readonly IStagedCase[])[] = await Promise.all(families.map(async (family) => {
    const exported: Readonly<Record<string, () => readonly IStagedCase[]>> = await import(`./${family}Cases.ts`);
    return exported[`${family}Cases`]!();
  }));
  return listed.flat();
}
