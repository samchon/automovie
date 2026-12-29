import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentWater,
  IAutoMovieStaging,
  IAutoMovieStagingInfluence,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
type Path = readonly (string | number)[];

interface IResolvedWater {
  readonly water: IAutoMovieEnvironmentWater;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly offsetZ: number;
}

/**
 * Resolve `IAutoMovieStagingInfluenceFluid.water` references from declared session
 * environments before staging playback (#8829).
 *
 * Performs zero environment reads and zero allocations when no fluid influence
 * references an environment water body.
 */
export function resolveStagingWater(
  staging: IAutoMovieStaging,
  readEnvironment: (
    id: string,
    scope?: readonly IAutoMovieCompilerOwner[],
  ) => IAutoMovieEnvironmentDeclaration | undefined,
): IAutoMovieStagingResult<IAutoMovieStaging, IAutoMovieStaging | null> {
  if (!hasWaterInfluence(staging.statements)) {
    return { success: true, value: staging };
  }

  const gravityMag: number =
    Math.hypot(staging.gravity.x, staging.gravity.y, staging.gravity.z) || 9.81;
  const envCache = new Map<string, IAutoMovieEnvironmentDeclaration | null>();
  const readCached = (id: string): IAutoMovieEnvironmentDeclaration | null => {
    let cached = envCache.get(id);
    if (cached === undefined) {
      cached = readEnvironment(id) ?? null;
      envCache.set(id, cached);
    }
    return cached;
  };

  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  let changed: boolean = false;

  const visitStatements = (
    list: readonly IAutoMovieStagingStatement[],
    basePath: Path,
  ): readonly IAutoMovieStagingStatement[] => {
    let localChanged: boolean = false;
    const out: IAutoMovieStagingStatement[] = new Array(list.length);
    for (let i: number = 0; i < list.length; ++i) {
      const stmt = list[i]!;
      const stmtPath: Path = [...basePath, i];
      const next = visitStatement(stmt, stmtPath);
      out[i] = next;
      if (next !== stmt) localChanged = true;
    }
    if (localChanged) changed = true;
    return localChanged ? out : list;
  };

  const visitStatement = (
    stmt: IAutoMovieStagingStatement,
    stmtPath: Path,
  ): IAutoMovieStagingStatement => {
    switch (stmt.type) {
      case "group": {
        const nextStmts = visitStatements(stmt.statements, [...stmtPath, "statements"]);
        return nextStmts === stmt.statements ? stmt : { ...stmt, statements: nextStmts };
      }
      case "choice": {
        let groupsChanged: boolean = false;
        const nextGroups = stmt.groups.map((g, gi) => {
          const nextStmts = visitStatements(g.statements, [...stmtPath, "groups", gi, "statements"]);
          if (nextStmts === g.statements) return g;
          groupsChanged = true;
          return { ...g, statements: nextStmts };
        });
        return groupsChanged ? { ...stmt, groups: nextGroups } : stmt;
      }
      case "cycle": {
        let membersChanged: boolean = false;
        const nextMembers = stmt.members.map((m, mi) => {
          const mp: Path = [...stmtPath, "members", mi];
          const nextStmts = visitStatements(m.statements, [...mp, "statements"]);
          const nextBefore = m.before ? visitStatements(m.before, [...mp, "before"]) : m.before;
          const nextAfter = m.after ? visitStatements(m.after, [...mp, "after"]) : m.after;
          if (nextStmts === m.statements && nextBefore === m.before && nextAfter === m.after)
            return m;
          membersChanged = true;
          return {
            ...m,
            statements: nextStmts,
            ...(nextBefore !== undefined ? { before: nextBefore } : {}),
            ...(nextAfter !== undefined ? { after: nextAfter } : {}),
          };
        });
        return membersChanged ? { ...stmt, members: nextMembers } : stmt;
      }
      case "influence":
        return resolveInfluence(stmt, stmtPath);
      case "addition":
      case "base":
      case "condition":
      case "coupling":
      case "cut":
      case "goal":
      case "instant":
      case "keys":
      case "lock":
      case "manner":
      case "meeting":
      case "path":
      case "relation":
      case "release":
      case "replace":
      case "set":
      case "shape":
        return stmt;
    }
  };

  const resolveInfluence = (
    stmt: IAutoMovieStagingInfluence,
    stmtPath: Path,
  ): IAutoMovieStagingInfluence => {
    if (stmt.law.type !== "fluid" || stmt.law.water === undefined) return stmt;
    const law: IAutoMovieStagingInfluenceFluid = stmt.law;
    const waterRef = law.water!;
    const envId: string | undefined = waterRef.environment;
    if (envId === undefined || envId === "") {
      errors.push(
        waterFinding(
          "missing",
          [...stmtPath, "law", "water", "environment"],
          envId ?? null,
          "A declared environment identifier",
          "Fluid water reference must name the environment declaring the water body.",
          "Specify `water.environment` with the id of a declared environment.",
        ),
      );
      return stmt;
    }
    const envDecl = readCached(envId);
    if (envDecl === null) {
      errors.push(
        waterFinding(
          "reference",
          [...stmtPath, "law", "water", "environment"],
          envId,
          "A registered environment declaration",
          `Environment "${envId}" referenced by fluid water law is not declared in this session.`,
          "Register the environment declaration before compiling the staging.",
        ),
      );
      return stmt;
    }
    const found = findWaterInEnvironment(envDecl, waterRef.path);
    if (found === null) {
      errors.push(
        waterFinding(
          "reference",
          [...stmtPath, "law", "water", "path"],
          waterRef.path.join("/"),
          "A declared water body path in the environment",
          `No water body "${waterRef.path.join("/")}" exists in environment "${envId}".`,
          "Reference an existing terrain water id or [terrainId, waterId] path in the environment.",
        ),
      );
      return stmt;
    }
    const prepared = AutoMoviePhysicsFluidWaves.prepareWater(found.water, gravityMag);
    if (!prepared.success) {
      for (const err of prepared.errors) {
        errors.push(
          waterFinding(
            "range",
            [...stmtPath, "law", "water"],
            waterRef.path.join("/"),
            "A valid environment water wave law",
            err.reason,
            err.fix,
          ),
        );
      }
    }
    if (prepared.warnings) {
      for (const warn of prepared.warnings) {
        warnings.push({
          ...waterFinding(
            "range",
            [...stmtPath, "law", "water"],
            waterRef.path.join("/"),
            "An invertible water wave spectrum",
            warn.reason,
            warn.fix,
          ),
          severity: "warning",
        });
      }
    }

    const nextLaw: IAutoMovieStagingInfluenceFluid = {
      ...law,
      surface: {
        type: "offset",
        from: { type: "world" },
        by: {
          position: {
            x: found.offsetX,
            y: found.offsetY + found.water.height,
            z: found.offsetZ,
          },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      bounded: found.water.unbounded === true ? false : true,
      ...(prepared.success && found.water.waves !== undefined
        ? { waves: found.water.waves }
        : {}),
      ...(found.water.flow !== undefined ? { flow: found.water.flow } : {}),
      water: waterRef,
    };
    return { ...stmt, law: nextLaw };
  };

  const nextStatements = visitStatements(staging.statements, ["statements"]);
  const nextStaging: IAutoMovieStaging = changed
    ? { ...staging, statements: nextStatements }
    : staging;
  const beside = warnings.length > 0 ? { warnings } : {};
  return errors.length === 0
    ? { success: true, value: nextStaging, ...beside }
    : { success: false, value: nextStaging, errors, ...beside };
}

function hasWaterInfluence(statements: readonly IAutoMovieStagingStatement[]): boolean {
  for (let i: number = 0; i < statements.length; ++i) {
    const stmt = statements[i]!;
    switch (stmt.type) {
      case "influence":
        if (stmt.law.type === "fluid" && stmt.law.water !== undefined) return true;
        break;
      case "group":
        if (hasWaterInfluence(stmt.statements)) return true;
        break;
      case "choice":
        for (const g of stmt.groups) if (hasWaterInfluence(g.statements)) return true;
        break;
      case "cycle":
        for (const m of stmt.members) {
          if (hasWaterInfluence(m.statements)) return true;
          if (m.before && hasWaterInfluence(m.before)) return true;
          if (m.after && hasWaterInfluence(m.after)) return true;
        }
        break;
      case "addition":
      case "base":
      case "condition":
      case "coupling":
      case "cut":
      case "goal":
      case "instant":
      case "keys":
      case "lock":
      case "manner":
      case "meeting":
      case "path":
      case "relation":
      case "release":
      case "replace":
      case "set":
      case "shape":
        break;
    }
  }
  return false;
}

function findWaterInEnvironment(
  decl: IAutoMovieEnvironmentDeclaration,
  path: readonly [string, ...string[]],
): IResolvedWater | null {
  const fromEntries = searchEntries(decl.entries, path);
  if (fromEntries !== null) return fromEntries;
  if (decl.space?.layout?.entries) {
    return searchEntries(
      decl.space.layout.entries as readonly IAutoMovieEnvironmentEntry[],
      path,
    );
  }
  return null;
}

function searchEntries(
  entries: readonly IAutoMovieEnvironmentEntry[],
  path: readonly [string, ...string[]],
): IResolvedWater | null {
  for (const entry of entries) {
    if (entry.type !== "place" || entry.content.type !== "terrain") continue;
    const waters = entry.content.water ?? [];
    const offset = entry.place?.offset;
    for (const water of waters) {
      const matched =
        (path.length === 1 && path[0] === water.id) ||
        (path.length === 2 && path[0] === entry.id && path[1] === water.id) ||
        (water.region !== undefined &&
          path.length === water.region.length + 1 &&
          path[path.length - 1] === water.id &&
          water.region.every((seg, i) => seg === path[i]));
      if (matched) {
        return {
          water,
          offsetX: typeof offset?.x === "number" ? offset.x : 0,
          offsetY: typeof offset?.y === "number" ? offset.y : 0,
          offsetZ: typeof offset?.z === "number" ? offset.z : 0,
        };
      }
    }
  }
  return null;
}

function waterFinding(
  kind: AutoMovieStagingFindingKind,
  segments: Path,
  value: Finding["value"],
  expected: string,
  reason: string,
  fix: string,
): Finding {
  return {
    domain: "compiler",
    producer: "staging.water",
    kind,
    severity: "error",
    path: "",
    segments,
    sources: [],
    iterations: [],
    value,
    expected,
    reason,
    fix,
  };
}
