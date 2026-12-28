import { AutoMovieGeometryText } from "@automovie/geometry";
import * as path from "node:path";

import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { createPackageLocator } from "../production/imports/createPackageLocator";
import { followProductionPackages } from "../production/imports/followProductionPackages";
import type { IMotionTakeDigests } from "./IMotionTakeDigests";
import type { IMotionTakeGraph } from "./IMotionTakeGraph";

/**
 * Identify every package a take's source reaches, its imports and what they
 * depend on, by name, version and the digest of its files. Two package managers
 * that install the same bytes give the same identity.
 *
 * @param digests Measures the packages. Takes that share it read each package once.
 * @returns The provider id `npm:<name>` and its version, such as
 *   `1.2.0 sha256:<digest>`, sorted by name. Several installed copies of one
 *   name are listed together.
 */
export async function identifyMotionTakePackages(
  root: string,
  imports: IMotionTakeGraph["packages"],
  digests: IMotionTakeDigests,
): Promise<Map<string, string>> {
  const named: Map<string, Set<string>> = new Map();
  for (const { name, issuer } of imports) {
    const from: string = path.dirname(path.join(root, issuer));
    const names: Set<string> = named.get(from) ?? new Set();
    named.set(from, names.add(name));
  }
  const starts: { from: string; names: string[] }[] = [...named].map(
    ([from, names]): { from: string; names: string[] } => ({
      from,
      names: [...names],
    }),
  );
  const locate: ReturnType<typeof createPackageLocator> =
    createPackageLocator("production");
  for (const { from, names } of starts) {
    const find: (name: string) => string | null = locate(from);
    for (const name of names)
      if (find(name) === null)
        throw new Error(`take-provenance: package ${name} is not installed`);
  }

  const packages: IProductionPackage[] = followProductionPackages(
    starts,
    locate,
  );
  const copies: Map<string, string[]> = new Map();
  for (const { folder, manifest } of packages) {
    if (manifest.name === undefined)
      throw new Error(`take-provenance: the package in ${folder} has no name`);
    const digest: string = await digests.folder(folder);
    const versions: string[] = copies.get(manifest.name) ?? [];
    // A private package may have no version; its digest identifies it alone.
    versions.push(
      [manifest.version, `sha256:${digest}`]
        .filter((part: string | undefined): boolean => part !== undefined)
        .join(" "),
    );
    copies.set(manifest.name, versions);
  }
  return new Map(
    [...copies]
      .sort(([a], [b]): number => AutoMovieGeometryText.compareCodeUnits(a, b))
      .map(([name, versions]): [string, string] => [
        `npm:${name}`,
        [...new Set(versions)]
          .sort(AutoMovieGeometryText.compareCodeUnits)
          .join(", "),
      ]),
  );
}
