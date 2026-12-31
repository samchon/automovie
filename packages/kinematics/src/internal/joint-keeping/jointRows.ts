import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/** Declaration numbers only. Each reader still applies the current clock and open intervals. */
export function jointRows(
  { staging, jointIndex }: Pick<ITimed, "staging" | "jointIndex">,
): ReturnType<typeof collect> {
  return (jointIndex ?? collect)(staging.statements);
}

export namespace jointRows {
  /** One schedule can acquire a new selection, for example after a contact opens. */
  export function prepare(): typeof collect {
    let previous: readonly IAutoMovieResolvedStatement[] | undefined;
    let index: ReturnType<typeof collect> | undefined;
    return (statements) => {
      if (!index || statements !== previous) {
        index = collect(statements);
        previous = statements;
      }
      return index;
    };
  }
}

function collect(statements: readonly IAutoMovieResolvedStatement[]) {
  const keys = new Map<number, number[]>();
  const releases = new Map<number, number[]>();
  const locks: number[] = [];
  for (const [number, { statement, bodies }] of statements.entries()) {
    if (statement.type === "lock") locks.push(number);
    if (statement.type !== "keys" && statement.type !== "release") continue;
    const rows = statement.type === "keys" ? keys : releases;
    const body = bodies[0]!;
    const row = rows.get(body);
    if (row) row.push(number);
    else rows.set(body, [number]);
  }
  let uses: ReturnType<typeof coordinatesOf> | undefined;
  return {
    keys, releases, locks,
    uses: () => {
      uses ??= coordinatesOf(statements);
      return uses;
    },
  };
}

/** Only a rig with coupled joints needs to know which axes are already spoken for. */
function coordinatesOf(statements: readonly IAutoMovieResolvedStatement[]) {
  const named: Set<number>[] = [];
  const drivers: Set<number>[] = [];
  for (const { statement, coordinates } of statements) {
    if (statement.type === "relation") continue;
    for (const use of coordinates)
      for (const coordinate of use.coordinates) {
        (named[use.body] ??= new Set()).add(coordinate);
        if (statement.type === "keys" ||
          (statement.type === "path" && statement.course.type === "rate" && use === coordinates[0]))
          (drivers[use.body] ??= new Set()).add(coordinate);
      }
  }
  return { named, drivers };
}
