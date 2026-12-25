import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieStaging,
  IAutoMovieStagingDemand,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/** Closed set of statement variants understood by pre-opening body pruning. */
const KNOWN_STATEMENT_TYPES: ReadonlySet<string> = new Set([
  "instant",
  "base",
  "relation",
  "coupling",
  "goal",
  "path",
  "keys",
  "group",
  "cycle",
  "influence",
  "addition",
  "manner",
  "meeting",
  "replace",
  "lock",
  "cut",
  "release",
  "shape",
  "condition",
  "choice",
]);

/**
 * Prune completely uncoupled, unread bodies and their exclusive statements
 * before `AutoMovieKinematicsStagingOpening.read` when `demand.report === false`
 * and `demand.outputs` selects a subset of bodies.
 *
 * Computes the transitive closure across a bipartite body/statement coupling
 * graph covering:
 * - `body.start`, `body.exists`, and `body.layers` (`lays[*].at`, `lays[*].of.body`, `by[*].body`),
 * - direct body references (`body`, `bodies`, `onto`, `goal.roots`, `replace.ends`),
 * - named statement/relation references (`relation`, `statement`, `frame.without`, `manner.of`),
 * - shared-clock or mandatory statements (`event`, `choice`, `cycle`, `until`, `replace`,
 *   conditional `lock`, `condition`, `required` goal, `fastest` pace, `staging.end` edge).
 *
 * Falls back cleanly to the unpruned staging whenever `staging.clearance !== null`
 * or any wildcard body set (`bodies: []`, `all`, `except`), unresolved named
 * statement reference, or unrecognized statement variant appears.
 */
export function pruneStagingForDemand(
  staging: IAutoMovieStaging,
  demand?: IAutoMovieStagingDemand,
  isWornBy?: (
    dressing: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    body: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => boolean,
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
  const keptBodies: Set<string> = new Set();
  for (const output of demand.outputs)
    if (knownIds.has(output.body)) keptBodies.add(output.body);
  if (keptBodies.size === 0 || keptBodies.size === knownIds.size)
    return { staging, bodyIndices: null, statementIndices: null };

  // Index every declared statement id (including nested statements inside groups/choices/cycles)
  // to its enclosing top-level statement index so named statement/relation/instant refs resolve cleanly.
  const statementsById: Map<string, number[]> = new Map();
  const pureFixedInstants: Set<number> = new Set();
  const flags: { uncertain: boolean } = { uncertain: false };
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const statement = staging.statements[i]!;
    indexStatementIds(statement, i, statementsById, flags);
    if (
      statement.type === "instant" &&
      statement.at?.type === "second" &&
      (statement.bounds === undefined || statement.bounds.length === 0)
    )
      pureFixedInstants.add(i);
  }
  if (flags.uncertain)
    return { staging, bodyIndices: null, statementIndices: null };

  const bodyToBodies: Map<string, Set<string>> = new Map(
    staging.bodies.map((body) => [body.id, new Set<string>()]),
  );
  const bodyToStatements: Map<string, Set<number>> = new Map(
    staging.bodies.map((body) => [body.id, new Set<number>()]),
  );
  const bodyToPureInstants: Map<string, Set<number>> = new Map(
    staging.bodies.map((body) => [body.id, new Set<number>()]),
  );
  const statementToBodies: readonly Set<string>[] = staging.statements.map(
    () => new Set<string>(),
  );
  const statementToStatements: readonly Set<number>[] = staging.statements.map(
    () => new Set<number>(),
  );
  const statementToPureInstants: readonly Set<number>[] =
    staging.statements.map(() => new Set<number>());
  const pureInstantUsedByAny: Set<number> = new Set();
  const keptStatements: Set<number> = new Set();

  const linkBodies = (a: string, b: string): void => {
    if (a === b) return;
    bodyToBodies.get(a)?.add(b);
    bodyToBodies.get(b)?.add(a);
  };
  const linkBodyStatement = (bodyId: string, stmtIndex: number): void => {
    bodyToStatements.get(bodyId)?.add(stmtIndex);
    statementToBodies[stmtIndex]!.add(bodyId);
  };
  const linkStatements = (a: number, b: number): void => {
    if (a === b) return;
    statementToStatements[a]!.add(b);
    statementToStatements[b]!.add(a);
  };

  // Scan body-level declarations (`start`, `exists`, `layers`) and worn/wearer coupling.
  if (isWornBy !== undefined) {
    for (let i: number = 0; i < staging.bodies.length; ++i) {
      const a = staging.bodies[i]!;
      if (a.rig.type !== "reference") continue;
      for (let j: number = 0; j < staging.bodies.length; ++j) {
        if (i === j) continue;
        const b = staging.bodies[j]!;
        if (b.rig.type === "reference" && isWornBy(a.rig, b.rig))
          linkBodies(a.id, b.id);
      }
    }
  }
  for (const body of staging.bodies) {
    const refs: Set<string> = new Set();
    const stmtNames: Set<string> = new Set();
    if (body.start !== undefined)
      collectRefs(body.start, knownIds, refs, stmtNames, flags);
    if (body.exists !== undefined)
      collectRefs(body.exists, knownIds, refs, stmtNames, flags);
    if (body.layers !== undefined) {
      // Absent `layer.by` means every other body's solids take matter off the layer.
      if (body.layers.some((layer) => layer.by === undefined))
        return { staging, bodyIndices: null, statementIndices: null };
      collectRefs(body.layers, knownIds, refs, stmtNames, flags);
    }
    if (flags.uncertain)
      return { staging, bodyIndices: null, statementIndices: null };
    for (const ref of refs) linkBodies(body.id, ref);
    for (const name of stmtNames) {
      const targets = statementsById.get(name);
      if (targets === undefined)
        return { staging, bodyIndices: null, statementIndices: null };
      for (const target of targets) {
        if (pureFixedInstants.has(target)) {
          bodyToPureInstants.get(body.id)?.add(target);
          pureInstantUsedByAny.add(target);
        } else linkBodyStatement(body.id, target);
      }
    }
  }

  // `boundMoments` constrains `staging.end` to be `>=` every ordinary moment across all bodies.
  // Only prune when `staging.end` resolves to a provably fixed timestamp and no fixed instant
  // lies past it, so dropping unrequested bodies can never shorten or invalidate the staging end.
  if (staging.end === undefined)
    return { staging, bodyIndices: null, statementIndices: null };
  const endSecond: number | null = fixedEndSecond(
    staging.end,
    staging.statements,
    statementsById,
    pureFixedInstants,
  );
  if (endSecond === null)
    return { staging, bodyIndices: null, statementIndices: null };
  for (const idx of pureFixedInstants) {
    const inst = staging.statements[idx]!;
    if (
      inst.type === "instant" &&
      inst.at?.type === "second" &&
      inst.at.second > endSecond
    )
      return { staging, bodyIndices: null, statementIndices: null };
  }
  // Scan `staging.end` for instant/edge references to statements (now proven fixed).
  {
    const endBodies: Set<string> = new Set();
    const endStmts: Set<string> = new Set();
    collectRefs(staging.end, knownIds, endBodies, endStmts, flags);
    if (flags.uncertain)
      return { staging, bodyIndices: null, statementIndices: null };
    for (const id of endBodies) keptBodies.add(id);
    for (const name of endStmts) {
      const targets = statementsById.get(name);
      if (targets === undefined)
        return { staging, bodyIndices: null, statementIndices: null };
      for (const target of targets) {
        if (pureFixedInstants.has(target)) pureInstantUsedByAny.add(target);
        keptStatements.add(target);
      }
    }
  }

  // Scan every top-level statement for body refs, named statement/relation/instant refs, and clock seeds.
  const statementHasRefs: boolean[] = new Array(staging.statements.length).fill(
    false,
  );
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const statement = staging.statements[i]!;
    const refs: Set<string> = new Set();
    const stmtNames: Set<string> = new Set();
    collectRefs(statement, knownIds, refs, stmtNames, flags, true);
    if (statement.type === "influence" && refs.size === 0)
      flags.uncertain = true;
    if (flags.uncertain)
      return { staging, bodyIndices: null, statementIndices: null };
    statementHasRefs[i] = refs.size > 0 || stmtNames.size > 0;
    for (const id of refs) linkBodyStatement(id, i);
    for (const name of stmtNames) {
      const targets = statementsById.get(name);
      if (targets === undefined)
        return { staging, bodyIndices: null, statementIndices: null };
      for (const target of targets) {
        if (pureFixedInstants.has(target)) {
          statementToPureInstants[i]!.add(target);
          pureInstantUsedByAny.add(target);
        } else linkStatements(i, target);
      }
    }
    if (isSharedClockOrMandatory(statement)) keptStatements.add(i);
  }

  // Transitive closure over the bipartite body/statement graph.
  const bodyQueue: string[] = [...keptBodies];
  const stmtQueue: number[] = [...keptStatements];
  while (bodyQueue.length > 0 || stmtQueue.length > 0) {
    while (bodyQueue.length > 0) {
      const current: string = bodyQueue.pop()!;
      for (const pureIdx of bodyToPureInstants.get(current) ?? [])
        keptStatements.add(pureIdx);
      for (const nextBody of bodyToBodies.get(current) ?? []) {
        if (!keptBodies.has(nextBody)) {
          keptBodies.add(nextBody);
          bodyQueue.push(nextBody);
        }
      }
      for (const stmt of bodyToStatements.get(current) ?? []) {
        if (!keptStatements.has(stmt)) {
          keptStatements.add(stmt);
          stmtQueue.push(stmt);
        }
      }
    }
    while (stmtQueue.length > 0) {
      const current: number = stmtQueue.pop()!;
      for (const pureIdx of statementToPureInstants[current]!)
        keptStatements.add(pureIdx);
      for (const bodyId of statementToBodies[current]!) {
        if (!keptBodies.has(bodyId)) {
          keptBodies.add(bodyId);
          bodyQueue.push(bodyId);
        }
      }
      for (const nextStmt of statementToStatements[current]!) {
        if (!keptStatements.has(nextStmt)) {
          keptStatements.add(nextStmt);
          stmtQueue.push(nextStmt);
        }
      }
    }
  }

  if (keptBodies.size === staging.bodies.length)
    return { staging, bodyIndices: null, statementIndices: null };

  const bodies: IAutoMovieStaging["bodies"][number][] = [];
  const bodyIndices: number[] = [];
  for (let i: number = 0; i < staging.bodies.length; ++i) {
    const body = staging.bodies[i]!;
    if (keptBodies.has(body.id)) {
      bodies.push(body);
      bodyIndices.push(i);
    }
  }

  const statements: IAutoMovieStagingStatement[] = [];
  const statementIndices: number[] = [];
  for (let i: number = 0; i < staging.statements.length; ++i) {
    if (
      keptStatements.has(i) ||
      (!statementHasRefs[i] && !pureInstantUsedByAny.has(i))
    ) {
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

/** Map declared statement ids (including nested statements) to their top-level statement index. */
function indexStatementIds(
  statement: IAutoMovieStagingStatement,
  topIndex: number,
  byId: Map<string, number[]>,
  flags: { uncertain: boolean },
): void {
  if (!KNOWN_STATEMENT_TYPES.has(statement.type)) {
    flags.uncertain = true;
    return;
  }
  const existing = byId.get(statement.id);
  if (existing === undefined) byId.set(statement.id, [topIndex]);
  else if (!existing.includes(topIndex)) existing.push(topIndex);
  if (statement.type === "group") {
    for (const child of statement.statements)
      indexStatementIds(child, topIndex, byId, flags);
  } else if (statement.type === "choice") {
    for (const group of statement.groups)
      for (const child of group.statements)
        indexStatementIds(child, topIndex, byId, flags);
  } else if (statement.type === "cycle") {
    for (const member of statement.members)
      for (const child of member.statements)
        indexStatementIds(child, topIndex, byId, flags);
  }
}

/**
 * Collect every declared body id and named statement/relation/instant id referenced
 * anywhere inside a value, flagging wildcards or uncertain references.
 */
function collectRefs(
  value: unknown,
  knownIds: ReadonlySet<string>,
  bodies: Set<string>,
  statements: Set<string>,
  flags: { uncertain: boolean },
  isStatementNode: boolean = false,
): void {
  if (flags.uncertain || value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (let i: number = 0; i < value.length; ++i)
      collectRefs(value[i], knownIds, bodies, statements, flags, isStatementNode);
    return;
  }
  if (
    ArrayBuffer.isView(value) ||
    value instanceof ArrayBuffer ||
    value instanceof Map
  )
    return;
  const record = value as Readonly<Record<string, unknown>>;
  if (
    record.all === true ||
    (Object.hasOwn(record, "except") && record.except !== undefined)
  ) {
    flags.uncertain = true;
    return;
  }
  // Named instant reference (`IAutoMovieInstantNamed`), distinct from declared `IAutoMovieStagingInstant`.
  if (!isStatementNode && record.type === "instant" && typeof record.id === "string") {
    if (record.pass !== undefined || record.later !== undefined) {
      flags.uncertain = true;
      return;
    }
    statements.add(record.id);
  }
  if (!isStatementNode && record.type === "edge") {
    if (record.pass !== undefined || record.later !== undefined) {
      flags.uncertain = true;
      return;
    }
  }
  if (typeof record.body === "string" && knownIds.has(record.body))
    bodies.add(record.body);
  if (Array.isArray(record.bodies)) {
    // In `IAutoMovieBodySet`, an empty `bodies` list means every other body.
    if (record.bodies.length === 0) {
      flags.uncertain = true;
      return;
    }
    for (const item of record.bodies)
      if (typeof item === "string" && knownIds.has(item)) bodies.add(item);
  }
  // `frame.projected.onto` and `path.course.route.onto` name body surfaces.
  if (Array.isArray(record.onto)) {
    for (const item of record.onto)
      if (typeof item === "string" && knownIds.has(item)) bodies.add(item);
  }
  // `goal.roots` names bodies whose roots may move for the goal.
  if (record.type === "goal" && Array.isArray(record.roots)) {
    for (const item of record.roots)
      if (typeof item === "string" && knownIds.has(item)) bodies.add(item);
  }
  if (record.type === "replace" && Array.isArray(record.ends)) {
    for (const item of record.ends)
      if (typeof item === "string" && knownIds.has(item)) bodies.add(item);
  }
  // Named statement/relation references across couplings, measures, predicates, frames, manners, and edges.
  if (typeof record.relation === "string") statements.add(record.relation);
  if (typeof record.statement === "string") statements.add(record.statement);
  if (record.type === "base" && Array.isArray(record.without)) {
    for (const item of record.without)
      if (typeof item === "string") statements.add(item);
  }
  if (record.type === "manner" && Array.isArray(record.of)) {
    for (const item of record.of)
      if (typeof item === "string") statements.add(item);
  }
  for (const [key, item] of Object.entries(record)) {
    if (key === "location" || key === "rig") continue;
    if (
      isStatementNode &&
      record.type === "group" &&
      key === "statements"
    ) {
      collectRefs(item, knownIds, bodies, statements, flags, true);
      continue;
    }
    if (
      isStatementNode &&
      ((record.type === "choice" && key === "groups") ||
        (record.type === "cycle" && key === "members")) &&
      Array.isArray(item)
    ) {
      for (const container of item) {
        if (container === null || typeof container !== "object") continue;
        for (const [subKey, subVal] of Object.entries(
          container as Readonly<Record<string, unknown>>,
        )) {
          if (subKey === "location") continue;
          collectRefs(
            subVal,
            knownIds,
            bodies,
            statements,
            flags,
            subKey === "statements",
          );
        }
      }
      continue;
    }
    collectRefs(item, knownIds, bodies, statements, flags, false);
  }
}

/**
 * Resolve `staging.end` to a provably invariant fixed second if every leaf is a
 * unique top-level pure fixed `second` instant (with no `bounds`, `pass`, or `later`).
 * Returns `null` whenever `staging.end` can depend on dropped bodies or statements.
 */
function fixedEndSecond(
  reference: IAutoMovieStaging["end"],
  statements: readonly IAutoMovieStagingStatement[],
  statementsById: ReadonlyMap<string, readonly number[]>,
  pureFixedInstants: ReadonlySet<number>,
): number | null {
  if (reference === undefined) return null;
  if (reference.type === "between") {
    if (
      !Number.isFinite(reference.share) ||
      reference.share < 0 ||
      reference.share > 1
    )
      return null;
    const from: number | null = fixedEndSecond(
      reference.from,
      statements,
      statementsById,
      pureFixedInstants,
    );
    const to: number | null = fixedEndSecond(
      reference.to,
      statements,
      statementsById,
      pureFixedInstants,
    );
    if (from === null || to === null) return null;
    const value: number = from + (to - from) * reference.share;
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (
    reference.type !== "instant" ||
    reference.pass !== undefined ||
    reference.later !== undefined
  )
    return null;
  const targets = statementsById.get(reference.id);
  if (targets === undefined || targets.length !== 1) return null;
  const idx: number = targets[0]!;
  if (!pureFixedInstants.has(idx)) return null;
  const statement = statements[idx]!;
  if (statement.type !== "instant" || statement.at?.type !== "second")
    return null;
  const offset: number = reference.offset ?? 0;
  if (!Number.isFinite(statement.at.second) || !Number.isFinite(offset))
    return null;
  const value: number = statement.at.second + offset;
  return Number.isFinite(value) && value >= 0 ? value : null;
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
