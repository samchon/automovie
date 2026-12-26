import { readdirSync } from "node:fs";

import type { IStagedCase } from "./IStagedCase";

/**
 * Every use of the acts, family after family.
 *
 * A family is a file `<family>Cases.ts` of this folder that exports a function of the same name.
 */
export async function listStagedCases(): Promise<readonly IStagedCase[]> {
  return loadFamilies(listStagedCases.families());
}
export namespace listStagedCases {
  /** All staged case family names in deterministic lexicographic order. */
  export function families(): readonly string[] {
    return readdirSync(__dirname)
      .flatMap((file) => /^(\w+)Cases\.ts$/.exec(file)?.[1] ?? [])
      .filter((family) => family !== "listStaged")
      .sort();
  }

  /** Deterministic disjoint slice of {@link families} belonging to `bucket` of `buckets`. */
  export function familiesInBucket(bucketIndex: number, buckets: number): readonly string[] {
    if (!Number.isInteger(buckets) || buckets < 1 || !Number.isInteger(bucketIndex) || bucketIndex < 0 || bucketIndex >= buckets)
      throw new RangeError(`invalid staged case bucket ${bucketIndex}/${buckets}`);
    return families().filter((_, index) => index % buckets === bucketIndex);
  }

  /** Load only the staged cases whose families belong to `bucketIndex` of `buckets`. */
  export async function bucket(bucketIndex: number, buckets: number): Promise<readonly IStagedCase[]> {
    return (await bucketByFamily(bucketIndex, buckets)).flatMap(([, cases]) => cases);
  }

  /** Load the families in `bucketIndex` of `buckets` preserving each family's case list. */
  export async function bucketByFamily(
    bucketIndex: number,
    buckets: number,
  ): Promise<readonly (readonly [family: string, cases: readonly IStagedCase[]])[]> {
    const families: readonly string[] = familiesInBucket(bucketIndex, buckets);
    return Promise.all(
      families.map(async (family): Promise<readonly [string, readonly IStagedCase[]]> => {
        const exported: Readonly<Record<string, () => readonly IStagedCase[]>> = await import(`./${family}Cases.ts`);
        return [family, exported[`${family}Cases`]!()] as const;
      }),
    );
  }
}

async function loadFamilies(families: readonly string[]): Promise<readonly IStagedCase[]> {
  const listed: readonly (readonly IStagedCase[])[] = await Promise.all(families.map(async (family) => {
    const exported: Readonly<Record<string, () => readonly IStagedCase[]>> = await import(`./${family}Cases.ts`);
    return exported[`${family}Cases`]!();
  }));
  return listed.flat();
}
