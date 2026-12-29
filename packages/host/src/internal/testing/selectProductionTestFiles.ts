import type { IHostOption } from "../command/IHostOption";
import { TEST_OPTIONS } from "./TEST_OPTIONS";

/** Select discovered production tests by command tokens. */
export function selectProductionTestFiles(
  args: readonly string[],
  names: readonly string[],
): Set<string> {
  const selection: { include: string[]; exclude: string[] } = {
    include: [],
    exclude: [],
  };
  let group: "include" | "exclude" | undefined;
  let count: number = 0;

  // Refuse an option occurrence that collected no terms.
  function finishGroup(): void {
    if (group !== undefined && count === 0)
      throw new Error(`--${group} requires at least one nonblank term.`);
  }

  // Name what the command takes beside the token it refuses.
  function refuse(argument: string): never {
    throw new Error(
      `Unexpected argument ${JSON.stringify(argument)}; automovie test takes only ${TEST_OPTIONS.map((option: IHostOption): string => `--${option.name} ${option.value}`).join(" and ")}.`,
    );
  }

  // Keep each supplied substring after checking the option grammar.
  function append(key: "include" | "exclude", value: string): void {
    if (value.trim().length === 0 || value.startsWith("-"))
      throw new Error(
        `--${key} requires a nonblank term, not ${JSON.stringify(value)}.`,
      );
    selection[key].push(value);
  }

  for (const argument of args) {
    if (argument.startsWith("-")) {
      finishGroup();
      const option: RegExpExecArray | null =
        /^--(include|exclude)(?:=([\s\S]*))?$/u.exec(argument);
      if (option === null) refuse(argument);
      const key: "include" | "exclude" = option[1] as "include" | "exclude";
      if (option[2] !== undefined) {
        append(key, option[2]);
        group = undefined;
      } else {
        group = key;
        count = 0;
      }
    } else {
      if (group === undefined) refuse(argument);
      append(group, argument);
      ++count;
    }
  }
  finishGroup();
  const include: Set<string> = new Set(selection.include);
  const exclude: Set<string> = new Set(selection.exclude);
  const matched: Set<string> = new Set();
  const selected: Set<string> = new Set();
  for (const name of new Set(names)) {
    let take: boolean = include.size === 0;
    let skip: boolean = false;
    for (const term of include) {
      if (take && matched.has(term) && !exclude.has(term)) continue;
      if (name.includes(term)) {
        matched.add(term);
        take = true;
        if (exclude.has(term)) skip = true;
      }
    }
    for (const term of exclude) {
      if (include.has(term) || ((!take || skip) && matched.has(term))) continue;
      if (name.includes(term)) {
        matched.add(term);
        skip = true;
      }
    }
    if (take && !skip) selected.add(name);
  }
  for (const key of ["include", "exclude"] as const)
    for (const term of selection[key])
      if (!matched.has(term))
        throw new Error(
          `--${key} term ${JSON.stringify(term)} matched no test.`,
        );
  if (selected.size === 0)
    throw new Error("The test selection matched nothing.");
  return selected;
}
