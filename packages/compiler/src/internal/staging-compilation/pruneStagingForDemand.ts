import type {
  IAutoMovieStaging,
  IAutoMovieStagingDemand,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/**
 * Prune completely uncoupled, unread bodies and their exclusive statements
 * before `AutoMovieKinematicsStagingOpening.read` when `demand.report === false`
 * and `demand.outputs` selects a subset of bodies.
 *
 * Computes the transitive closure of body couplings across `body.start`, all
 * multi-body statements, and any clock-affecting or mandatory statements
 * (`event`, `choice`, `cycle`, `until`, `change`, `condition`, `required` goal,
 * `fastest` pace). Bails out unchanged if global `staging.clearance !== null`
 * or any wildcard body set (`all`, `carried`, `except`) is present, so neither
 * motion nor findings for kept/coupled bodies can ever change.
 */
export function pruneStagingForDemand(
  staging: IAutoMovieStaging,
  demand?: IAutoMovieStagingDemand,
): {
  readonly staging: IAutoMovieStaging;
  readonly bodyIndices: readonly number[] | null;
  readonly statementIndices: readonly number[] | null;
} {
  if (
    demand?.report !== false ||
    demand.outputs === undefined ||
    demand.outputs.length === 0 ||
    staging.clearance !== null ||
    staging.bodies.length <= 1
  )
    return { staging, bodyIndices: null, statementIndices: null };

  const knownIds: ReadonlySet<string> = new Set(
    staging.bodies.map((body) => body.id),
  );
  const needed: Set<string> = new Set();
  for (const output of demand.outputs)
    if (knownIds.has(output.body)) needed.add(output.body);
  if (needed.size === 0 || needed.size === knownIds.size)
    return { staging, bodyIndices: null, statementIndices: null };

  const adj: Map<string, Set<string>> = new Map(
    staging.bodies.map((body) => [body.id, new Set<string>()]),
  );
  const linkGroup = (ids: ReadonlySet<string>): void => {
    if (ids.size < 2) return;
    const list: readonly string[] = [...ids];
    for (let i: number = 0; i < list.length; ++i) {
      const neighbors = adj.get(list[i]!)!;
      for (let j: number = 0; j < list.length; ++j)
        if (i !== j) neighbors.add(list[j]!);
    }
  };

  const flags: { wildcard: boolean } = { wildcard: false };
  for (const body of staging.bodies) {
    if (body.start === undefined) continue;
    const refs: Set<string> = new Set([body.id]);
    collectBodyRefs(body.start, knownIds, refs, flags);
    if (flags.wildcard)
      return { staging, bodyIndices: null, statementIndices: null };
    linkGroup(refs);
  }

  const statementBodies: readonly Set<string>[] = staging.statements.map(
    (statement) => {
      const refs: Set<string> = new Set();
      collectBodyRefs(statement, knownIds, refs, flags);
      if (statement.type === "influence" && refs.size === 0)
        flags.wildcard = true;
      if (isSharedClockOrMandatory(statement))
        for (const id of refs) needed.add(id);
      linkGroup(refs);
      return refs;
    },
  );
  if (flags.wildcard)
    return { staging, bodyIndices: null, statementIndices: null };

  // Transitive closure from demanded + clock/mandatory seed bodies.
  const queue: string[] = [...needed];
  while (queue.length > 0) {
    const current: string = queue.pop()!;
    for (const next of adj.get(current) ?? []) {
      if (!needed.has(next)) {
        needed.add(next);
        queue.push(next);
      }
    }
  }
  if (needed.size === staging.bodies.length)
    return { staging, bodyIndices: null, statementIndices: null };

  const bodies: IAutoMovieStaging["bodies"][number][] = [];
  const bodyIndices: number[] = [];
  for (let i: number = 0; i < staging.bodies.length; ++i) {
    const body = staging.bodies[i]!;
    if (needed.has(body.id)) {
      bodies.push(body);
      bodyIndices.push(i);
    }
  }

  const statements: IAutoMovieStagingStatement[] = [];
  const statementIndices: number[] = [];
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const refs = statementBodies[i]!;
    let keep: boolean = true;
    for (const id of refs) {
      if (!needed.has(id)) {
        keep = false;
        break;
      }
    }
    if (keep) {
      statements.push(staging.statements[i]!);
      statementIndices.push(i);
    }
  }

  return {
    staging: {
      ...staging,
      bodies,
      statements,
    },
    bodyIndices,
    statementIndices,
  };
}

/** Collect every declared body id referenced anywhere inside a value, flagging wildcards. */
function collectBodyRefs(
  value: unknown,
  knownIds: ReadonlySet<string>,
  out: Set<string>,
  flags: { wildcard: boolean },
): void {
  if (flags.wildcard || value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (let i: number = 0; i < value.length; ++i)
      collectBodyRefs(value[i], knownIds, out, flags);
    return;
  }
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer || value instanceof Map)
    return;
  const record = value as Readonly<Record<string, unknown>>;
  if (
    record.all === true ||
    (Object.hasOwn(record, "except") && record.except !== undefined)
  ) {
    flags.wildcard = true;
    return;
  }
  if (typeof record.body === "string" && knownIds.has(record.body))
    out.add(record.body);
  if (Array.isArray(record.bodies)) {
    // In `IAutoMovieBodySet`, an empty `bodies` list means every other body.
    if (record.bodies.length === 0) {
      flags.wildcard = true;
      return;
    }
    for (const item of record.bodies)
      if (typeof item === "string" && knownIds.has(item)) out.add(item);
  }
  if (record.type === "replace" && Array.isArray(record.ends)) {
    for (const item of record.ends)
      if (typeof item === "string" && knownIds.has(item)) out.add(item);
  }
  for (const [key, item] of Object.entries(record)) {
    if (key === "location" || key === "rig") continue;
    collectBodyRefs(item, knownIds, out, flags);
  }
}

/** Whether a statement (or any nested statement inside it) can affect the shared clock or is mandatory. */
function isSharedClockOrMandatory(statement: IAutoMovieStagingStatement): boolean {
  switch (statement.type) {
    case "instant":
      return statement.at?.type === "event";
    case "choice":
    case "cycle":
    case "replace":
    case "condition":
      return true;
    case "lock":
      return statement.while !== undefined;
    case "goal":
      return statement.required === true;
    case "path":
    case "keys":
      return statement.pace.type === "fastest";
    case "group":
      return (
        statement.until !== undefined ||
        statement.statements.some(isSharedClockOrMandatory)
      );
    default:
      return false;
  }
}
