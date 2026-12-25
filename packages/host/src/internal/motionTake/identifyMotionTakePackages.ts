import { AutoMovieGeometryText } from "@automovie/geometry";
import * as path from "node:path";

import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { hashText } from "../file/hashText";
import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { followProductionPackages } from "../production/imports/followProductionPackages";
import { hashPackageFiles } from "../production/imports/hashPackageFiles";
import { locateProductionPackage } from "../production/imports/locateProductionPackage";
import type { IMotionTakeGraph } from "./IMotionTakeGraph";

/**
 * Identify every package a take's source reaches, its imports and what they
 * depend on, by name, version and the digest of its files. Two package managers
 * that install the same bytes give the same identity.
 *
 * @returns The provider id `npm:<name>` and its version, such as
 *   `1.2.0 sha256:<digest>`, sorted by name. Several installed copies of one
 *   name are listed together.
 */
export async function identifyMotionTakePackages(
  root: string,
  imports: IMotionTakeGraph["packages"],
): Promise<Map<string, string>> {
  const starts: { from: string; names: string[] }[] = imports.map(
    ({ name, issuer }): { from: string; names: string[] } => ({
      from: path.dirname(path.join(root, issuer)),
      names: [name],
    }),
  );
  for (const { from, names } of starts)
    if (locateProductionPackage(from, names[0]!, "production") === null)
      throw new Error(`take-provenance: package ${names[0]} is not installed`);

  const packages: IProductionPackage[] = followProductionPackages(
    starts,
    "production",
  );
  const hash: InstalledFileHash = createInstalledFileHash();
  const copies: Map<string, string[]> = new Map();
  for (const { folder, manifest } of packages) {
    if (manifest.name === undefined)
      throw new Error(`take-provenance: the package in ${folder} has no name`);
    const digest: string = hashText(
      JSON.stringify(await hashPackageFiles(folder, "", hash)),
    );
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
