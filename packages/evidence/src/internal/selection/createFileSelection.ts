import type { IFileSelection } from "./IFileSelection";

/**
 * Prepare file patterns with the checker's own rules.
 *
 * `*` and `?` stay inside one name, `?` takes one Unicode code point, `**`
 * takes any number of folders, and the last pattern that matches decides. No
 * other character is special. The rules are those of `EvidenceFileGlob`
 * (`@wrtnlabs/evidence` 0.12.1, `lib/internal/EvidenceFileGlob.js`, MIT),
 * which is not imported because its package has one entry that loads every
 * parser.
 *
 * @reference [evidence](https://github.com/wrtnlabs/evidence): the rules of a file
 * pattern
 */
export function createFileSelection(
  patterns: readonly string[],
): IFileSelection {
  const compiled: ICompiledPattern[] = patterns.map(
    (pattern: string): ICompiledPattern => {
      const exclude: boolean = pattern.startsWith("!");
      return {
        exclude,
        segments: (exclude ? pattern.slice(1) : pattern)
          .split("/")
          .map((segment: string): RegExp | null =>
            segment === "**" ? null : compileSegment(segment),
          ),
      };
    },
  );
  function decide(location: string, folder: boolean): boolean {
    const names: string[] = location.split("/");
    let selected: boolean = false;
    for (const { exclude, segments } of compiled)
      if (!exclude) {
        if (match(segments, names, folder)) selected = true;
      } else if (
        (!folder || segments.at(-1) === null) &&
        match(segments, names, false)
      )
        selected = false;
    return selected;
  }
  return {
    matches: (file: string): boolean => decide(file, false),
    enters: (folder: string): boolean => decide(folder, true),
  };
}

/** One pattern's names in order, where `null` stands for `**`. */
interface ICompiledPattern {
  exclude: boolean;
  segments: (RegExp | null)[];
}

/** Match one name of a path. */
function compileSegment(segment: string): RegExp {
  return new RegExp(
    `^${segment
      .replace(/[\\^$.|+()[\]{}/]/gu, "\\$&")
      .replaceAll("*", ".*")
      .replaceAll("?", ".")}$`,
    "su",
  );
}

/** Match a whole path, or for a folder also the beginning of a longer one. */
function match(
  segments: readonly (RegExp | null)[],
  names: readonly string[],
  folder: boolean,
): boolean {
  if (names.length === 0 && folder) return segments.length > 0;
  const [segment, ...rest] = segments;
  if (segment === undefined) return names.length === 0;
  if (segment === null)
    return (
      match(rest, names, folder) ||
      (names.length > 0 && match(segments, names.slice(1), folder))
    );
  return (
    names.length > 0 &&
    segment.test(names[0]!) &&
    match(rest, names.slice(1), folder)
  );
}
