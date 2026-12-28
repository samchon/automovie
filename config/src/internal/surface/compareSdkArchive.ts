import { Minimatch } from "minimatch";

import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";
import type { ExportTarget } from "./ExportTarget";
import type { ISdkManifest } from "./ISdkManifest";
import { exportTargets } from "./exportTargets.ts";
import { prepareSdkShipped } from "./prepareSdkShipped.ts";

/**
 * List the differences between a package's trees and its packed files.
 *
 * What the package must hold comes from what it promises: each file its
 * manifest names, and one declaration for each source it publishes, with one
 * CommonJS module where the manifest names one. Missing build output can
 * otherwise be absent from both the disk inventory and the archive.
 */
export function compareSdkArchive(
  { files, publishConfig }: ISdkManifest,
  disk: readonly string[],
  archive: readonly string[],
): string[] {
  const { main, module, types, bin, exports }: ISdkManifest["publishConfig"] = publishConfig;
  const promised: string[] = [main, module, types, bin, exports].flatMap(
    (
      target: ISdkManifest["publishConfig"][keyof ISdkManifest["publishConfig"]],
    ): string[] =>
      exportTargets(target as ExportTarget | undefined),
  );
  const targets = new Set(promised);
  const shipped: (file: string) => boolean = prepareSdkShipped(files);
  const expected: Set<string> = new Set(disk.filter(shipped));
  // Per-file module emission runs when the manifest promises a CommonJS target
  // (`.js` or `.cjs`), or when an `.mjs`-only package emits sibling `.mjs`
  // modules under `lib/` beyond its bundled entrypoint(s) in `promised`.
  const emitsCommonJs: boolean = promised.some(
    (file: string): boolean => file.endsWith(".js") || file.endsWith(".cjs"),
  );
  const emitsPerFileEsm: boolean =
    !emitsCommonJs &&
    promised.some((file: string): boolean => file.endsWith(".mjs")) &&
    disk.some(
      (file: string): boolean =>
        file.startsWith("lib/") &&
        file.endsWith(".mjs") &&
        !targets.has(file),
    );
  const compiled: boolean = emitsCommonJs || emitsPerFileEsm;
  for (const file of disk) {
    if (
      !expected.has(file) ||
      !file.startsWith("src/") ||
      /\.d\.[cm]?ts$/u.test(file)
    )
      continue;
    const ending: (typeof SOURCE_ENDINGS)[number] | undefined =
      SOURCE_ENDINGS.find((suffix: (typeof SOURCE_ENDINGS)[number]): boolean =>
        file.endsWith(`.${suffix}`),
      );
    if (ending === undefined) continue;
    const [declaration, moduleFile]: readonly [string, string] =
      EMITTED_ENDINGS[ending];
    const stem: string = "lib/" + file.slice(4, -(ending.length + 1));
    for (const output of compiled
      ? [stem + moduleFile, stem + declaration]
      : [stem + declaration])
      if (shipped(output)) expected.add(output);
  }
  const actual: Set<string> = new Set();
  const errors: string[] = [];
  for (const file of archive) {
    if (file.endsWith("/")) continue;
    if (actual.has(file)) errors.push(`Duplicate packed file ${file}`);
    actual.add(file);
    if (
      /^(?:src|lib)\//u.test(file) &&
      !expected.has(file) &&
      !targets.has(file)
    )
      errors.push(`Unexpected packed file ${file}`);
  }
  // The root's own source is published beside its declaration.
  expected.add("src/index.ts");
  const matches = new Map<string, boolean>();
  for (const file of promised) {
    if (!file.includes("*")) {
      expected.add(file);
      continue;
    }
    let found = matches.get(file);
    if (found === undefined) {
      let pattern: Minimatch | undefined;
      found = archive.some((name) => {
        pattern ??= new Minimatch(file.replace("*", "**/*"), { dot: true });
        return pattern.match(name);
      });
      matches.set(file, found);
    }
    if (!found) errors.push(`No packed file matches ${file}`);
  }
  for (const file of expected)
    if (!actual.has(file)) errors.push(`Missing packed file ${file}`);
  return errors.sort((a: string, b: string): number =>
    a < b ? -1 : a > b ? 1 : 0,
  );
}

const EMITTED_ENDINGS: Readonly<
  Record<
    (typeof SOURCE_ENDINGS)[number],
    readonly [declaration: string, module: string]
  >
> = {
  ts: [".d.ts", ".js"],
  tsx: [".d.ts", ".js"],
  mts: [".d.mts", ".mjs"],
  cts: [".d.cts", ".cjs"],
};
