import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPlace,
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPartDetailCheck } from "./IPartDetailCheck";

/** Tolerance for comparing mass (kg), inertia (kg m^2), and coordinates (m). */
const EPS: number = 1e-6;

/**
 * Compare all physical products of a part compiled at `"low"` vs `"high"` detail:
 * mass, centre of mass, inertia tensor, joints (hierarchy, rest frames, axes and limits),
 * sites (translation, rotation, surface geometry and holds), and physical collider solids.
 */
export function comparePartPhysics(input: {
  readonly key: string;
  readonly owner: IPartDetailCheck.ISubject["owner"];
  readonly target: string;
  readonly lowProps: IAutoMovieCompiledModel.IMassProperties | null;
  readonly highProps: IAutoMovieCompiledModel.IMassProperties | null;
  readonly lowJoints: readonly IAutoMovieModelProducts.IJoint[];
  readonly highJoints: readonly IAutoMovieModelProducts.IJoint[];
  readonly lowSites: readonly IAutoMovieModelPlace[];
  readonly highSites: readonly IAutoMovieModelPlace[];
  readonly lowSolids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
  readonly highSolids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
}): IPartDetailCheck.IFinding[] {
  const findings: IPartDetailCheck.IFinding[] = [];
  const push = (
    kind:
      | "mass-mismatch"
      | "joints-mismatch"
      | "sites-mismatch"
      | "solids-mismatch",
    detail: string | null,
  ): void => {
    if (detail !== null)
      findings.push({
        kind,
        key: input.key,
        owner: input.owner,
        target: input.target,
        detail,
      });
  };
  push("mass-mismatch", compareProperties(input.lowProps, input.highProps));
  push("joints-mismatch", compareJoints(input.lowJoints, input.highJoints));
  push("sites-mismatch", compareSites(input.lowSites, input.highSites));
  push("solids-mismatch", compareSolids(input.lowSolids, input.highSolids));
  return findings;
}

function sameVec3(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    nclose(a.x, b.x, EPS) &&
    nclose(a.y, b.y, EPS) &&
    nclose(a.z, b.z, EPS)
  );
}

function sameQuat(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  const sign: number = dot < 0 ? -1 : 1;
  return (
    nclose(a.x, b.x * sign, EPS) &&
    nclose(a.y, b.y * sign, EPS) &&
    nclose(a.z, b.z * sign, EPS) &&
    nclose(a.w, b.w * sign, EPS)
  );
}

function sameTransform(a: IAutoMovieTransform, b: IAutoMovieTransform): boolean {
  return (
    sameVec3(a.translation, b.translation) &&
    sameQuat(a.rotation, b.rotation) &&
    sameVec3(a.scale, b.scale)
  );
}

function sameRigid(
  a: IAutoMovieRigidTransform | undefined,
  b: IAutoMovieRigidTransform | undefined,
): boolean {
  if (a === undefined && b === undefined) return true;
  if (a === undefined || b === undefined) return false;
  return sameVec3(a.position, b.position) && sameQuat(a.rotation, b.rotation);
}

function compareProperties(
  low: IAutoMovieCompiledModel.IMassProperties | null,
  high: IAutoMovieCompiledModel.IMassProperties | null,
): string | null {
  if (low === null && high === null) return null;
  if (low === null || high === null)
    return `mass null mismatch: low=${low === null ? "null" : low.mass}, high=${high === null ? "null" : high.mass}`;
  if (!nclose(low.mass, high.mass, EPS))
    return `mass differs: low=${low.mass} vs high=${high.mass}`;
  if (!sameVec3(low.centerOfMass, high.centerOfMass))
    return `centerOfMass differs: low=(${low.centerOfMass.x},${low.centerOfMass.y},${low.centerOfMass.z}) vs high=(${high.centerOfMass.x},${high.centerOfMass.y},${high.centerOfMass.z})`;
  const li = low.inertia;
  const hi = high.inertia;
  for (const field of ["xx", "yy", "zz", "xy", "xz", "yz"] as const) {
    if (!nclose(li[field], hi[field], EPS))
      return `inertia.${field} differs: low=${li[field]} vs high=${hi[field]}`;
  }
  return null;
}

function compareJoints(
  low: readonly IAutoMovieModelProducts.IJoint[],
  high: readonly IAutoMovieModelProducts.IJoint[],
): string | null {
  if (low.length !== high.length)
    return `joint count differs: low=${low.length} vs high=${high.length}`;
  for (let i: number = 0; i < low.length; i++) {
    const a = low[i]!;
    const b = high[i]!;
    if (a.id !== b.id || a.kind !== b.kind || a.parent !== b.parent)
      return `joint[${i}] differs: low=${a.id}:${a.kind}:${a.parent} vs high=${b.id}:${b.kind}:${b.parent}`;
    if (!sameTransform(a.rest, b.rest))
      return `joint ${a.id} rest transform differs`;
    if (a.axes.length !== b.axes.length)
      return `joint ${a.id} axis count differs: low=${a.axes.length} vs high=${b.axes.length}`;
    for (let j: number = 0; j < a.axes.length; j++) {
      const ax = a.axes[j]!;
      const bx = b.axes[j]!;
      if (ax.channel !== bx.channel || ax.unit !== bx.unit)
        return `joint ${a.id} axis[${j}] channel/unit differs`;
      if (!sameVec3(ax.direction, bx.direction))
        return `joint ${a.id} axis[${j}] direction differs`;
      if ((ax.range === null) !== (bx.range === null))
        return `joint ${a.id} axis[${j}] range nullability differs`;
      if (
        ax.range !== null &&
        bx.range !== null &&
        (!nclose(ax.range[0], bx.range[0], EPS) ||
          !nclose(ax.range[1], bx.range[1], EPS))
      )
        return `joint ${a.id} axis[${j}] range differs: [${ax.range[0]},${ax.range[1]}] vs [${bx.range[0]},${bx.range[1]}]`;
      if (!nclose(ax.home ?? 0, bx.home ?? 0, EPS))
        return `joint ${a.id} axis[${j}] home differs: ${ax.home ?? 0} vs ${bx.home ?? 0}`;
    }
  }
  return null;
}

function sameSurface(
  a: IAutoMovieModelPlaceSurface | undefined,
  b: IAutoMovieModelPlaceSurface | undefined,
): boolean {
  if (a === undefined && b === undefined) return true;
  if (a === undefined || b === undefined) return false;
  if (a.type !== b.type || !sameRigid(a.frame, b.frame)) return false;
  if (a.type === "point" && b.type === "point") return true;
  if (a.type === "line" && b.type === "line") {
    if (
      a.closed !== b.closed ||
      !nclose(a.radius, b.radius, EPS) ||
      a.points.length !== b.points.length
    )
      return false;
    return a.points.every((p, idx) => sameVec3(p, b.points[idx]!));
  }
  if (a.type === "patch" && b.type === "patch") {
    if (a.outline.length !== b.outline.length) return false;
    return a.outline.every(
      (p, idx) =>
        nclose(p.x, b.outline[idx]!.x, EPS) &&
        nclose(p.z, b.outline[idx]!.z, EPS),
    );
  }
  return false;
}

function compareSites(
  low: readonly IAutoMovieModelPlace[],
  high: readonly IAutoMovieModelPlace[],
): string | null {
  if (low.length !== high.length)
    return `site count differs: low=${low.length} vs high=${high.length}`;
  const lowSorted = [...low].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const highSorted = [...high].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (let i: number = 0; i < lowSorted.length; i++) {
    const a: IAutoMovieModelPlace = lowSorted[i]!;
    const b: IAutoMovieModelPlace = highSorted[i]!;
    if (a.id !== b.id) return `site[${i}] id differs: low=${a.id} vs high=${b.id}`;
    if (!sameVec3(a.frame.translation, b.frame.translation))
      return `site ${a.id} translation differs: low=(${a.frame.translation.x},${a.frame.translation.y},${a.frame.translation.z}) vs high=(${b.frame.translation.x},${b.frame.translation.y},${b.frame.translation.z})`;
    if (!sameQuat(a.frame.rotation, b.frame.rotation))
      return `site ${a.id} rotation differs`;
    if (!sameSurface(a.surface, b.surface))
      return `site ${a.id} surface differs`;
    const aHolds = "holds" in a ? a.holds : undefined;
    const bHolds = "holds" in b ? b.holds : undefined;
    if (JSON.stringify(aHolds ?? null) !== JSON.stringify(bHolds ?? null))
      return `site ${a.id} holds differs`;
  }
  return null;
}

function samePhysicalShape(
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
): boolean {
  if (
    a.kind !== b.kind ||
    a.material !== b.material ||
    !sameRigid(a.transform, b.transform)
  )
    return false;
  switch (a.kind) {
    case "sphere":
      return b.kind === "sphere" && nclose(a.radius, b.radius, EPS);
    case "capsule":
      return (
        b.kind === "capsule" &&
        nclose(a.radius, b.radius, EPS) &&
        nclose(a.halfLength, b.halfLength, EPS)
      );
    case "box":
      return b.kind === "box" && sameVec3(a.halfExtents, b.halfExtents);
    case "hull":
      return (
        b.kind === "hull" &&
        a.points.length === b.points.length &&
        a.points.every((p, idx) => sameVec3(p, b.points[idx]!))
      );
  }
}

function compareSolids(
  low: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
  high: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
): string | null {
  const lowKeys: string[] = Object.keys(low);
  const highKeys: string[] = Object.keys(high);
  if (lowKeys.length !== highKeys.length || lowKeys.some((key) => !Object.hasOwn(high, key)))
    return `solid link keys differ: low=${lowKeys.length} vs high=${highKeys.length}`;
  // Preserve the first finding in lexical order without sorting both sets of keys.
  let first: string | undefined;
  let detail: string | null = null;
  for (const key of lowKeys) {
    if (first !== undefined && key >= first) continue;
    const aList = low[key]!;
    const bList = high[key]!;
    if (aList.length !== bList.length) {
      first = key;
      detail = `solids[${key}] count differs: low=${aList.length} vs high=${bList.length}`;
      continue;
    }
    for (let i: number = 0; i < aList.length; i++) {
      if (!samePhysicalShape(aList[i]!, bList[i]!)) {
        first = key;
        detail = `solids[${key}][${i}] (${aList[i]!.kind}) differs between low and high`;
        break;
      }
    }
  }
  return detail;
}
