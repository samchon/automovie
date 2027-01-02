import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieStagingInfluence,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";

import { toRelativePartFinding } from "../session/part-model/toRelativePartFinding";
import type { IServiceHost } from "../session/IServiceHost";

type WaterAnswer = ReturnType<IServiceHost.ReadWaters>;
type Water = IServiceHost.Waters[number];
type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
type Path = readonly (string | number)[];

/**
 * Resolve `IAutoMovieStagingInfluenceFluid.water` references from declared session
 * environments before staging playback (#8829).
 *
 * Performs zero environment reads and zero allocations when no fluid influence
 * references an environment water body.
 */
export function resolveStagingWater(
  staging: IAutoMovieStaging,
  readEnvironment: (id: string) => WaterAnswer | undefined,
): IAutoMovieStagingResult<IAutoMovieStaging, IAutoMovieStaging | null> {
  if (!hasWaterInfluence(staging.statements)) {
    return { success: true, value: staging };
  }

  const { x, y, z } = staging.gravity ?? { x: 0, y: 0, z: 0 };
  const gravity: number = AutoMovieGeometryMath.hypot(x, y, z);
  // Statements can meet one water several times, and its waves are admitted once.
  const admitted = new Map<
    NonNullable<Water["waves"]>,
    ReturnType<typeof AutoMoviePhysicsFluidWaves.prepare>
  >();
  const admit = (
    waves: NonNullable<Water["waves"]>,
  ): ReturnType<typeof AutoMoviePhysicsFluidWaves.prepare> => {
    let answer = admitted.get(waves);
    if (answer === undefined)
      admitted.set(waves, answer = AutoMoviePhysicsFluidWaves.prepare(waves, gravity));
    return answer;
  };
  const envCache = new Map<string, WaterAnswer | null>();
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
    let answer = envCache.get(envId);
    if (answer === undefined) {
      answer = readEnvironment(envId) ?? null;
      envCache.set(envId, answer);
      if (answer) {
        const at = [...stmtPath, "law", "water", "environment"];
        for (const item of answer.warnings ?? [])
          warnings.push({ ...waterFinding("reference", at, envId, item.expected, item.reason, item.fix),
            severity: "warning", causes: [toRelativePartFinding(item)] });
        if (!answer.success)
          for (const item of answer.errors)
            errors.push({ ...waterFinding("reference", at, envId, item.expected, item.reason, item.fix),
              causes: [toRelativePartFinding(item)] });
      }
    }
    if (answer === null) {
      errors.push(waterFinding(
        "reference", [...stmtPath, "law", "water", "environment"], envId,
        "A registered environment declaration",
        `Environment "${envId}" referenced by fluid water law is not declared in this session.`,
        "Register the environment declaration before compiling the staging.",
      ));
      return stmt;
    }
    if (answer.value === null) return stmt;
    const matches = selectWaters(answer.value, waterRef.path);
    if (matches.length > 1) {
      errors.push(waterFinding(
        "ambiguous", [...stmtPath, "law", "water", "path"], JSON.stringify(waterRef.path),
        "One selected water occurrence",
        `The water reference identifies ${matches.length} occurrences in "${envId}".`,
        "Include all enclosing placement and terrain segments in the water path.",
      ));
      return stmt;
    }
    const found = matches[0];
    if (!found) {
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
    const prepared = found.waves && admit(found.waves);
    if (prepared && !prepared.success) {
      for (const err of prepared.errors) {
        // Without gravity no wave runs, and only the staging can change that.
        const weightless: boolean = err.axis === "gravity";
        if (weightless && errors.some(({ segments }) => segments[0] === "gravity")) continue;
        errors.push(
          waterFinding(
            "range",
            weightless ? ["gravity"] : [...stmtPath, "law", "water"],
            weightless ? gravity : waterRef.path.join("/"),
            "A valid environment water wave law",
            err.reason,
            err.fix,
          ),
        );
      }
    }
    if (prepared?.warnings) {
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

    // Referenced water replaces the complete authored wave law, including still water.
    const { waves: _inheritedWaves, ...base } = law;
    // The shore follows the surface frame. The bed stays at a fixed world
    // height even as the mean level changes or a wave passes overhead.
    const water = {
      ...waterRef,
      volume: {
        ...(found.bedDepth !== null && { bedY: found.restLevel - found.bedDepth }),
        ...(!found.unbounded && found.outline !== undefined && { outline: found.outline }),
        ...(!found.unbounded && found.holes !== undefined && { holes: found.holes }),
      },
    };
    const nextLaw: IAutoMovieStagingInfluenceFluid = {
      ...base,
      surface: {
        type: "offset",
        from: { type: "world" },
        by: {
          position: {
            x: found.frame.position.x,
            // Use one mean plane for equivalent level and height declarations.
            y: found.restLevel + (prepared?.success ? found.waves?.level ?? 0 : 0),
            z: found.frame.position.z,
          },
          rotation: surfaceYaw(found.frame.rotation),
        },
      },
      // The parcel limits the horizontal footprint. A sea still has air above its surface.
      bounded: true,
      ...(prepared?.success && found.waves !== undefined
        ? { waves: { ...limitWaves(found.waves, prepared.warnings), level: 0 } }
        : {}),
      ...(found.flow !== undefined ? { flow: found.flow } : {}),
      water,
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

/**
 * Use the literal occurrence path first, including child and repeat keys. The
 * shorthand omits only Geometry's penultimate "water" segment, or names a
 * single unambiguous water in the environment. Never split a slash in a key.
 */
function selectWaters(
  waters: readonly Water[],
  path: readonly [string, ...string[]],
): readonly Water[] {
  const exact: Water[] = [];
  const short: Water[] = [];
  for (const body of waters) {
    const parts = body.path;
    if (parts.at(-1) !== path.at(-1)) continue;
    if (parts.length === path.length && path.every((part, i) => part === parts[i])) {
      exact.push(body);
    } else if (path.length === 1 || (
      parts.length === path.length + 1 &&
      parts.at(-2) === "water" &&
      path.every((part, i) => i === path.length - 1 || part === parts[i])
    )) short.push(body);
  }
  return exact.length ? exact : short;
}

/**
 * State the choppiness that a sea runs with where the declared one was limited.
 *
 * The limit is told here, so forces and pictures that read the staging find the same waves and
 * limit and tell nothing again.
 */
function limitWaves(
  waves: NonNullable<Water["waves"]>,
  warnings: ReturnType<typeof AutoMoviePhysicsFluidWaves.prepare>["warnings"] = [],
): NonNullable<Water["waves"]> {
  if (waves.type !== "sea") return waves;
  const limit = warnings.find(({ axis }) => axis === "choppiness")?.feasible?.maximum;
  return typeof limit === "number" ? { ...waves, choppiness: limit } : waves;
}

/** Keep the water level horizontal while rotating local flow and wave phase together. */
function surfaceYaw(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  if (q.x === 0 && q.z === 0) return q;
  const x = 1 - 2 * (q.y * q.y + q.z * q.z);
  const z = 2 * (q.x * q.z - q.w * q.y);
  const half: number = AutoMovieGeometryMath.atan2(-z, x) / 2;
  return {
    x: 0,
    y: AutoMovieGeometryMath.sin(half),
    z: 0,
    w: AutoMovieGeometryMath.cos(half),
  };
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
