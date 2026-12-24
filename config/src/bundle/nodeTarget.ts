import * as fs from "node:fs";
import * as path from "node:path";

/**
 * The oldest Node a package supports, as esbuild names it.
 *
 * @param root The package's folder, whose manifest states `engines.node`.
 */
export function nodeTarget(root: string): string {
  const file: string = path.join(root, "package.json");
  const { engines }: { engines?: { node?: string } } = JSON.parse(
    fs.readFileSync(file, "utf8"),
  );
  const versions: number[][] = (engines?.node ?? "")
    .replace(/([<>=~^])\s+/gu, "$1")
    .split(/[\s|]+/u)
    .filter((bound: string): boolean => /\d/u.test(bound) && !bound.startsWith("<"))
    .map((bound: string): number[] => bound.replace(/^\D+/u, "").split(".").map(Number));
  if (versions.length === 0)
    throw new Error(`${file} states no Node version in engines.node.`);
  versions.sort((a: number[], b: number[]): number =>
    a[0]! - b[0]! || (a[1] ?? 0) - (b[1] ?? 0) || (a[2] ?? 0) - (b[2] ?? 0));
  return `node${versions[0]!.join(".")}`;
}
