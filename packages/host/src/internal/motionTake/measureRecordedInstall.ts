import type { IAutoMovieMotionTakeProvenance } from "@automovie/interface";

import type { IMotionTakeGraph } from "./IMotionTakeGraph";
import { readMotionTakeInstalledLock } from "./readMotionTakeInstalledLock";
import { readMotionTakePackageVersion } from "./readMotionTakePackageVersion";

/**
 * Measure the installation as a take saved before package digests recorded it:
 * a version for each package it names, and the pnpm lock when it names one.
 *
 * @param providers The installed providers of the saved record.
 * @returns The present version of each, in the record's order.
 */
export async function measureRecordedInstall(
  root: string,
  imports: IMotionTakeGraph["packages"],
  providers: readonly IAutoMovieMotionTakeProvenance.IProvider[],
): Promise<Map<string, string>> {
  const present: Map<string, string> = new Map();
  const issuers: Map<string, Set<string>> = new Map();
  for (const { name, issuer } of imports) {
    const group: Set<string> = issuers.get(name) ?? new Set();
    group.add(issuer);
    issuers.set(name, group);
  }
  for (const { id } of providers) {
    if (!id.startsWith("npm:")) {
      present.set(id, (await readMotionTakeInstalledLock(root)) ?? "absent");
      continue;
    }
    const name: string = id.slice("npm:".length);

    const versions: Set<string> = new Set();
    for (const issuer of issuers.get(name) ?? ["package.json"])
      versions.add(await readMotionTakePackageVersion(root, name, issuer));
    present.set(id, [...versions].join(", "));
  }
  return present;
}
