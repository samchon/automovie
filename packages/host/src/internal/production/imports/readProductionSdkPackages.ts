import { AutoMovieGeometryText } from "@automovie/geometry";
import * as path from "node:path";

import type { InstalledFileHash } from "../../file/InstalledFileHash";
import type { IProductionPackage } from "./IProductionPackage";
import type { IResolvedSdkPackage } from "./IResolvedSdkPackage";
import { listProductionPackages } from "./listProductionPackages";

/**
 * Sign every package a production's program can load by its name, version and
 * entry files. The signatures are sorted, so neither the listing order nor the
 * folders decide them.
 */
export async function readProductionSdkPackages(
  root: string,
  scope: "process" | "production",
  hash: InstalledFileHash,
): Promise<IResolvedSdkPackage[]> {
  const rows: IResolvedSdkPackage[] = await Promise.all(
    listProductionPackages(root, scope).map(
      async ({
        folder,
        manifest,
        text,
      }: IProductionPackage): Promise<IResolvedSdkPackage> => ({
        folder,
        manifest: text,
        signature: [
          manifest.name,
          manifest.version,
          await Promise.all(
            entryFiles([
              manifest.main ?? null,
              manifest.module ?? null,
              manifest.types ?? null,
              manifest.typings ?? null,
              typeof manifest.browser === "string" ? manifest.browser : null,
              manifest.exports ?? null,
            ]).map(
              async (file: string): Promise<[string, string | null]> => [
                file,
                await hash(path.join(folder, file)),
              ],
            ),
          ),
        ],
        runtimeEntries: (): string[] =>
          entryFiles([manifest.exports ?? manifest.main ?? "index.js"]).filter(
            (file: string): boolean => /\.(?:mjs|cjs|js)$/u.test(file),
          ),
      }),
    ),
  );
  return rows
    .map((row: IResolvedSdkPackage): [string, IResolvedSdkPackage] => [
      JSON.stringify(row.signature),
      row,
    ])
    .sort(
      (
        a: [string, IResolvedSdkPackage],
        b: [string, IResolvedSdkPackage],
      ): number => AutoMovieGeometryText.compareCodeUnits(a[0], b[0]),
    )
    .map(([, row]: [string, IResolvedSdkPackage]): IResolvedSdkPackage => row);
}

/** The named entry paths, excluding wildcard exports, in package-relative order. */
function entryFiles(
  values: readonly IProductionPackage.ExportTarget[],
): string[] {
  const targets: string[] = [];
  function collect(value: IProductionPackage.ExportTarget): void {
    if (typeof value === "string") targets.push(value);
    else if (value !== null)
      for (const inner of Object.values(value)) collect(inner);
  }
  values.forEach(collect);
  return [
    ...new Set(
      targets
        .filter((target: string): boolean => !target.includes("*"))
        .map((target: string): string => path.posix.normalize(target)),
    ),
  ].sort(AutoMovieGeometryText.compareCodeUnits);
}
