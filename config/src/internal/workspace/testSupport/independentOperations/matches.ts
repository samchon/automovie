import { minimatch } from "minimatch";

/** Match a path against ordered include and `!` exclude globs. */
export function matches(patterns: readonly string[], file: string): boolean {
  let selected = false;
  for (const pattern of patterns) {
    if (pattern.startsWith("!")) {
      if (minimatch(file, pattern.slice(1), { dot: true })) selected = false;
    } else if (minimatch(file, pattern, { dot: true })) selected = true;
  }
  return selected;
}

