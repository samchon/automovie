import type {
  IAutoMovieCompiledModel,
  IAutoMovieErrorBase,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sameExact, showExact } from "../../../internal/test/part-changes/exactValue";
import type { IPartDetailCheck } from "./IPartDetailCheck";

/**
 * Compare all physical products of a part compiled at `"low"` vs `"high"` detail: mass, centre of
 * mass, inertia tensor, joints (hierarchy, rest frames, axes and limits), sites (translation,
 * rotation, surface geometry and holds), physical collider solids and the findings in their order.
 *
 * The detail of a drawing changes none of them, so every number has to be the same one.
 */
export function comparePartPhysics(input: {
  readonly key: string;
  readonly choice?: string;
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
  readonly lowFindings?: readonly IFinding[];
  readonly highFindings?: readonly IFinding[];
}): IPartDetailCheck.IFinding[] {
  const findings: IPartDetailCheck.IFinding[] = [];
  const push = (kind: IPartDetailCheck.IFinding["kind"], detail: string | null): void => {
    if (detail !== null)
      findings.push({
        kind,
        key: input.key,
        choice: input.choice ?? "default",
        owner: input.owner,
        target: input.target,
        detail,
      });
  };
  push("mass-mismatch", compareProperties(input.lowProps, input.highProps));
  push("joints-mismatch", compareJoints(input.lowJoints, input.highJoints));
  push("sites-mismatch", compareSites(input.lowSites, input.highSites));
  push("solids-mismatch", compareSolids(input.lowSolids, input.highSolids));
  push("findings-mismatch", compareFindings(input.lowFindings ?? [], input.highFindings ?? []));
  return findings;
}

type IFinding = Pick<IAutoMovieErrorBase, "severity" | "kind" | "path" | "value" | "reason">;

/** The same fields with the same values, signed zero included. */
function same(a: unknown, b: unknown, skip?: ReadonlySet<string>): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [left, right] = [a, b] as [Record<string, unknown>, Record<string, unknown>];
  const keys: ReadonlySet<string> = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (skip?.has(key)) continue;
    if (Object.hasOwn(left, key) !== Object.hasOwn(right, key)) return false;
    if (!same(left[key], right[key])) return false;
  }
  return true;
}

function compareProperties(
  low: IAutoMovieCompiledModel.IMassProperties | null,
  high: IAutoMovieCompiledModel.IMassProperties | null,
): string | null {
  if (low === null && high === null) return null;
  if (low === null || high === null)
    return `mass null mismatch: low=${low === null ? "null" : low.mass}, high=${high === null ? "null" : high.mass}`;
  if (!same(low.mass, high.mass))
    return `mass differs: low=${low.mass} vs high=${high.mass}`;
  if (!same(low.centerOfMass, high.centerOfMass))
    return `centerOfMass differs: low=${point(low.centerOfMass)} vs high=${point(high.centerOfMass)}`;
  for (const field of ["xx", "yy", "zz", "xy", "xz", "yz"] as const)
    if (!same(low.inertia[field], high.inertia[field]))
      return `inertia.${field} differs: low=${low.inertia[field]} vs high=${high.inertia[field]}`;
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
    if (!same(a.rest, b.rest)) return `joint ${a.id} rest transform differs`;
    if (!same(a.parts, b.parts)) return `joint ${a.id} attached parts differ`;
    if (!same(a.motion, b.motion)) return `joint ${a.id} motion differs`;
    if (a.axes.length !== b.axes.length)
      return `joint ${a.id} axis count differs: low=${a.axes.length} vs high=${b.axes.length}`;
    for (let j: number = 0; j < a.axes.length; j++) {
      const ax = a.axes[j]!;
      const bx = b.axes[j]!;
      if (ax.channel !== bx.channel || ax.unit !== bx.unit)
        return `joint ${a.id} axis[${j}] channel/unit differs`;
      if (!same(ax.direction, bx.direction))
        return `joint ${a.id} axis[${j}] direction differs`;
      if (!same(ax.range, bx.range))
        return `joint ${a.id} axis[${j}] range differs: [${ax.range?.join(",")}] vs [${bx.range?.join(",")}]`;
      if (!same(ax.home ?? 0, bx.home ?? 0))
        return `joint ${a.id} axis[${j}] home differs: ${ax.home ?? 0} vs ${bx.home ?? 0}`;
    }
    if (!same(a, b, HOMES)) return `joint ${a.id} differs`;
  }
  return null;
}

/** The axes are told above, where a home that is left out counts as zero. */
const HOMES: ReadonlySet<string> = new Set(["axes"]);

function compareSites(
  low: readonly IAutoMovieModelPlace[],
  high: readonly IAutoMovieModelPlace[],
): string | null {
  if (low.length !== high.length)
    return `site count differs: low=${low.length} vs high=${high.length}`;
  let first: string | undefined;
  let detail: string | null = null;
  let remaining: Map<string, IAutoMovieModelPlace> | undefined;
  for (let i = 0; i < low.length; ++i) {
    const a = low[i]!;
    const id = a.id;
    if (remaining === undefined && id !== high[i]!.id) {
      remaining = new Map();
      for (let j = i; j < high.length; ++j) {
        const site = high[j]!;
        remaining.set(site.id, site);
      }
      if (remaining.size !== high.length - i) return compareSortedSites(low, high);
    }
    const b = remaining === undefined ? high[i]! : remaining.get(id);
    if (b === undefined) return compareSortedSites(low, high);
    remaining?.delete(id);
    if (first !== undefined && id >= first) continue;
    const difference = compareSite(id, a, b);
    if (difference !== null) {
      first = id;
      detail = difference;
    }
  }
  return detail;
}

/** Keep the original lexical diagnostic for different names or duplicate keys. */
function compareSortedSites(
  low: readonly IAutoMovieModelPlace[],
  high: readonly IAutoMovieModelPlace[],
): string | null {
  const order = (a: IAutoMovieModelPlace, b: IAutoMovieModelPlace) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  const left = [...low].sort(order);
  const right = [...high].sort(order);
  for (let i = 0; i < left.length; ++i) {
    const a = left[i]!;
    const b = right[i]!;
    if (a.id !== b.id) return `site[${i}] id differs: low=${a.id} vs high=${b.id}`;
    const difference = compareSite(a.id, a, b);
    if (difference !== null) return difference;
  }
  return null;
}

/** The name is known to match, and is read no further. */
const NAME: ReadonlySet<string> = new Set(["id"]);

function compareSite(id: string, a: IAutoMovieModelPlace, b: IAutoMovieModelPlace): string | null {
  if (!same(a.frame.translation, b.frame.translation))
    return `site ${id} translation differs: low=${point(a.frame.translation)} vs high=${point(b.frame.translation)}`;
  if (!same(a.frame.rotation, b.frame.rotation)) return `site ${id} rotation differs`;
  if (!same(a.surface, b.surface)) return `site ${id} surface differs`;
  if (!same(a.holds, b.holds)) return `site ${id} holds differs`;
  if (a.rides !== b.rides || a.materialPart !== b.materialPart)
    return `site ${id} carrier differs`;
  if (!same(a, b, NAME)) return `site ${id} contact differs`;
  return null;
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
      // The id of a standalone leaf follows the id of its model.
      if (!same(aList[i], bList[i], NAME)) {
        first = key;
        detail = `solids[${key}][${i}] (${aList[i]!.kind}) differs between low and high`;
        break;
      }
    }
  }
  return detail;
}

function compareFindings(low: readonly IFinding[], high: readonly IFinding[]): string | null {
  const length = Math.max(low.length, high.length);
  for (let i = 0; i < length; ++i) {
    const a = low[i];
    const b = high[i];
    const sameFinding = a !== undefined && b !== undefined &&
      sameExact(
        { severity: a.severity, kind: a.kind, path: a.path, value: a.value, reason: a.reason },
        { severity: b.severity, kind: b.kind, path: b.path, value: b.value, reason: b.reason },
      );
    if (!sameFinding)
      return `finding[${i}] differs: low=${a === undefined ? "none" : showExact(a)} vs high=${b === undefined ? "none" : showExact(b)}`;
  }
  return null;
}

function point({ x, y, z }: IAutoMovieVector3): string {
  return `(${x},${y},${z})`;
}
