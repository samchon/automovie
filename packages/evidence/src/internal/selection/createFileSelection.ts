import type { IFileSelection } from "./IFileSelection";

/**
 * Prepare file patterns with the checker's own rules.
 *
 * `*` and `?` stay inside one name, `?` takes one Unicode code point, `**`
 * takes any number of folders, and the last pattern that matches decides. No
 * other character is special. The checker package is not imported here because
 * its entry loads every parser.
 *
 * @reference [evidence](https://github.com/wrtnlabs/evidence): the rules of a file
 * pattern
 */
export function createFileSelection(
  patterns: readonly string[],
): IFileSelection {
  const compiled: ICompiledPattern[] = patterns.map(compilePattern);
  function decide(location: string, folder: boolean): boolean {
    const names: string[] = splitLocation(location);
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

/** Normalize and compile one authored glob pattern. */
function compilePattern(raw: string): ICompiledPattern {
  if (raw.trim() === "") throw new Error("Glob strings must not be empty.");
  const exclude: boolean = raw.startsWith("!");
  let value: string = (exclude ? raw.slice(1) : raw).replaceAll("\\", "/");
  while (value.startsWith("./")) value = value.slice(2);
  if (value === "")
    throw new Error("The exclusion marker '!' must be followed by a glob.");
  if (value.startsWith("/") || /^[A-Za-z]:/u.test(value))
    throw new Error(`Glob '${raw}' must be relative to its population root.`);
  if (value.endsWith("/")) value = value.slice(0, -1);
  const parts: string[] = value.split("/");
  if (parts.includes("") || parts.includes(".."))
    throw new Error(`Glob '${raw}' contains an empty segment or escapes its root.`);
  const segments: (RegExp | null)[] = [];
  for (const segment of parts)
    if (segment === "**") {
      if (segments.at(-1) !== null) segments.push(null);
    } else segments.push(compileSegment(segment));
  return { exclude, segments };
}

/** Split a candidate path into portable relative segments. */
function splitLocation(value: string): string[] {
  let normalized: string = value.replaceAll("\\", "/");
  while (normalized.startsWith("./")) normalized = normalized.slice(2);
  normalized = normalized.replace(/^\/+|\/+$/gu, "");
  return normalized === "" || normalized === "." ? [] : normalized.split("/");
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
  let patternIndex: number = 0;
  let pathIndex: number = 0;
  let starPattern: number = -1;
  let starPath: number = 0;
  while (pathIndex < names.length) {
    if (patternIndex < segments.length && segments[patternIndex] === null) {
      starPattern = patternIndex++;
      starPath = pathIndex;
    } else if (
      patternIndex < segments.length &&
      segments[patternIndex]!.test(names[pathIndex]!)
    ) {
      ++patternIndex;
      ++pathIndex;
    } else if (starPattern !== -1) {
      patternIndex = starPattern + 1;
      pathIndex = ++starPath;
    } else return false;
  }
  if (folder) return patternIndex < segments.length || starPattern !== -1;
  while (patternIndex < segments.length && segments[patternIndex] === null)
    ++patternIndex;
  return patternIndex === segments.length;
}
