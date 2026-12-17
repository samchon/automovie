import type { IReviewSelection } from "./IReviewSelection";

/**
 * Match only the positive, fixed-depth selectors from `createUnitFiles` and
 * the verdict path. User claims pass through untouched.
 *
 * Follow `@wrtnlabs/evidence` 0.11.1 `EvidenceFileGlob` path semantics without
 * loading its checker. Each question mark consumes one Unicode code point.
 * A file match and a directory prefix can coexist at the same depth.
 */
export function prepareReviewSelection(
  selectors: readonly string[],
): (relative: string) => IReviewSelection {
  const patterns: string[][] = selectors.map((selector: string): string[] =>
    selector.split("/"),
  );
  return (relative: string): IReviewSelection => {
    const path: string = relative
      .replaceAll("\\", "/")
      .replace(/^(?:\.\/)+/u, "")
      .replace(/^\/+|\/+$/gu, "");
    const segments: string[] = path === "" || path === "."
      ? []
      : path.split("/");
    let selected: boolean = false;
    let descendant: boolean = false;
    for (const pattern of patterns) {
      if (segments.length > pattern.length) continue;
      if (!segments.every((value: string, index: number): boolean => {
        const token: string = pattern[index]!;
        if (token === "*") return true;
        if (token === "*.md") return value.endsWith(".md");
        if (token === "???-*") return /^.{3}-/su.test(value);
        if (token === "???-*.md")
          return /^.{3}-/su.test(value) && value.endsWith(".md");
        return token === value;
      })) continue;
      if (segments.length === pattern.length) selected = true;
      else descendant = true;
      if (selected && descendant) break;
    }
    return { selected, descendant };
  };
}
