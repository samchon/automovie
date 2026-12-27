import { isDeepStrictEqual } from "node:util";

import type { ISdkManifest } from "../internal/surface/ISdkManifest";

/**
 * Compare the packed manifest's entry points with the publication contract.
 *
 * Report the package identity first, then the entry fields, then public
 * paths in declaration order. Conditions on one path are order-sensitive.
 */
export function packedEntryErrors(
  manifest: ISdkManifest,
  packed: Pick<ISdkManifest, "name"> & Partial<ISdkManifest["publishConfig"]>,
): string[] {
  const errors: string[] = [];
  const expected: ISdkManifest["publishConfig"] = manifest.publishConfig;
  if (manifest.name !== packed.name)
    errors.push(`Packed name ${packed.name} differs from ${manifest.name}`);
  for (const key of ["main", "module", "types", "bin"] as const)
    if (!isDeepStrictEqual(expected[key], packed[key]))
      errors.push(`Packed ${key} differs from publishConfig.${key}`);
  const keys: Set<string> = new Set([
    ...Object.keys(expected.exports),
    ...Object.keys(packed.exports ?? {}),
  ]);
  for (const key of keys) {
    const promised: ISdkManifest["publishConfig"]["exports"][string] = expected.exports[key];
    const actual: typeof promised | undefined = packed.exports?.[key];
    if (!isDeepStrictEqual(promised, actual))
      errors.push(`Packed export ${key} differs from publishConfig.exports`);
    else if (typeof promised === "object" && typeof actual === "object" &&
      !isDeepStrictEqual(Object.keys(promised), Object.keys(actual)))
      errors.push(`Packed export ${key} changes the order of its conditions`);
  }
  return errors;
}
