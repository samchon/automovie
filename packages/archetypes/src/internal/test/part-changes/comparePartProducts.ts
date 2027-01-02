import { AutoMovieGeometryTolerance } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IPartComparison } from "./IPartComparison";
import type { IPartProducts } from "./IPartProducts";
import { measureFeatures } from "./measureFeatures";

type Field = keyof IPartProducts;
type Row = Readonly<Record<string, unknown>>;

/** Every product, so that a comparison names the equal ones too. */
const FIELDS: Readonly<Record<Field, true>> = {
  bounds: true, solids: true, ports: true, sites: true, controls: true, joints: true,
  couplings: true, symmetries: true, relations: true, fits: true, boundRelations: true,
  contacts: true, rig: true, weight: true, masses: true,
  looks: true, yields: true, lines: true, drag: true, restitution: true, outcome: true,
  fractures: true, limits: true, dimensions: true, errors: true, warnings: true, unavailable: true,
};

/** The members of each spatial product that are frames and sizes; all of them for `true`. */
const SPATIAL: Readonly<Partial<Record<Field, true | ReadonlySet<string>>>> = {
  bounds: true,
  solids: true,
  ports: true,
  sites: new Set(["frame", "surface", "extent"]),
  joints: new Set(["rest"]),
};

/** Vectors that are lengths along their axes and no place. */
const SIZES: ReadonlySet<string> = new Set(["size", "halfExtents", "scale"]);

/**
 * List every value in which two things differ, by product.
 *
 * Equal things give equal numbers, so nothing is allowed for. Rows with an `id` are matched by it
 * and by how often it came before, so an extra, a missing and a doubled name each differ.
 */
export function comparePartProducts(
  expected: IPartProducts,
  actual: IPartProducts,
  { renamed = {}, approximate }: IPartComparison.IOptions = {},
): IPartComparison {
  const nameOf = (name: string): string =>
    Object.hasOwn(renamed, name) ? renamed[name]! : name;
  const features = approximate ? measureFeatures(expected, nameOf) : null;

  const extentOf = (field: Field, key: string, item: unknown): number => {
    if (field === "solids") return features!.of([key]);
    if (field === "bounds") {
      const { x, y, z } = (item as IPartProducts.IBounds).size;
      return Math.max(x, y, z);
    }
    if (field === "joints")
      return features!.of((item as { parts: readonly string[] }).parts.map(nameOf));
    if (field === "ports") {
      const [x, y, z] = (item as { xyz: readonly [number, number, number] }).xyz;
      return features!.at({ x, y, z });
    }
    return features!.at((item as { frame: { translation: IAutoMovieVector3 } }).frame.translation);
  };

  const compare = (field: Field): readonly IPartComparison.IDifference[] => {
    const out: IPartComparison.IDifference[] = [];
    const spatial = approximate ? SPATIAL[field] : undefined;

    /** @param extent Of the feature that stands there; absent where nothing may be missed. */
    const walk = (left: unknown, right: unknown, at: string, key: string, extent?: number): void => {
      if (Object.is(left, right)) return;
      if (left === right) {
        out.push({ at, expected: left, actual: right });
        return;
      }
      if (extent !== undefined) {
        if (within(left, right, key, extent)) return;
        // A place is missed as a whole. One coordinate says nothing about the feature.
        // Another form may also list the corners of an equal hull in another order.
        if (key === "points" || (coordinates(left) !== null && coordinates(right) !== null)) {
          out.push({ at, expected: left, actual: right });
          return;
        }
      }
      const [a, b] = [rowsOf(left, nameOf), rowsOf(right)];
      if (a === null || b === null) {
        const expectedName = typeof left === "string" ? nameOf(left) : left;
        if (expectedName !== right) out.push({ at, expected: left, actual: right });
        return;
      }
      for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const childAt = at === field ? name : `${at}.${name}`;
        if (Object.hasOwn(a, name) !== Object.hasOwn(b, name)) {
          out.push({ at: childAt, expected: a[name], actual: b[name] });
          continue;
        }
        walk(a[name], b[name], childAt, name, extent);
      }
    };

    const [left, right] = [expected[field], actual[field]];
    if (spatial === undefined || left === null || right === null) {
      walk(left, right, field, field);
      return out;
    }
    const whole = field === "bounds";
    const [a, b] = whole
      ? [{ [field]: left }, { [field]: right }]
      : [rowsOf(left, nameOf)!, rowsOf(right)!];
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const [one, other] = [(a as Row)[name], (b as Row)[name]];
      const extent = one === undefined ? undefined : extentOf(field, name, one);
      if (spatial === true || one === undefined || other === undefined) {
        walk(one, other, name, name, extent);
        continue;
      }
      for (const part of new Set([...Object.keys(one as Row), ...Object.keys(other as Row)]))
        walk(
          (one as Row)[part], (other as Row)[part], `${name}.${part}`, part,
          spatial.has(part) ? extent : undefined,
        );
    }
    return out;
  };

  return Object.fromEntries(
    Object.keys(FIELDS).map((field) => [field, compare(field as Field)]),
  ) as unknown as IPartComparison;
}

/** The members of an object, or the rows of a list by their id; null for a plain value. */
function rowsOf(value: unknown, nameOf: (name: string) => string = (name) => name): Row | null {
  if (typeof value !== "object" || value === null) return null;
  if (!Array.isArray(value) && !ArrayBuffer.isView(value))
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [nameOf(name), item]));
  const seen: Map<string, number> = new Map();
  return Object.fromEntries(
    Array.from(value as readonly unknown[], (item, index) => {
      const id: unknown = (item as { readonly id?: unknown } | null | undefined)?.id;
      if (typeof id !== "string") return [String(index), item];
      const name = nameOf(id);
      const count = (seen.get(name) ?? 0) + 1;
      seen.set(name, count);
      return [count === 1 ? name : `${name}#${count}`, item];
    }),
  );
}

/** Whether a frame or a size misses the expected one by no more than the policy allows. */
function within(expected: unknown, actual: unknown, key: string, extent: number): boolean {
  // Halving a length and taking a difference round it, which must not decide at the bound itself.
  const rounding = (...lengths: readonly number[]): number =>
    2 * Number.EPSILON * Math.max(extent, ...lengths.map(Math.abs));
  const sized = (size: number, other: number): boolean =>
    Math.abs(other - size) <=
    AutoMovieGeometryTolerance.sizeTolerance(size, extent || undefined) + rounding(size, other);
  if (typeof expected === "number" && typeof actual === "number") return sized(expected, actual);
  if (key === "points" && Array.isArray(expected) && Array.isArray(actual)) {
    const met = (from: readonly unknown[], to: readonly unknown[]): boolean =>
      from.every((corner) => to.some((other) => within(corner, other, "corner", extent)));
    return expected.length === actual.length && met(expected, actual) && met(actual, expected);
  }
  const [a, b] = [coordinates(expected), coordinates(actual)];
  if (a === null || b === null || a.length !== b.length) return false;
  const vector = ([x, y, z]: readonly number[]): IAutoMovieVector3 => ({ x: x!, y: y!, z: z! });
  if (a.length === 4) {
    const turn = (v: readonly number[]): IAutoMovieQuaternion => ({ ...vector(v), w: v[3]! });
    return AutoMovieGeometryTolerance.withinRotation(turn(b), turn(a));
  }
  if (SIZES.has(key)) return a.every((size, i) => sized(size, b[i]!));
  return extent > 0 &&
    AutoMovieGeometryTolerance.positionError(vector(b), vector(a)) <=
      AutoMovieGeometryTolerance.positionTolerance(extent) + rounding(...a, ...b);
}

/** Three coordinates of a place or four of a turn, however they are spelled. */
function coordinates(value: unknown): readonly number[] | null {
  if (typeof value !== "object" || value === null) return null;
  const list: readonly unknown[] = Array.isArray(value)
    ? value
    : (() => {
        const { x, y, z, w, ...rest } = value as Row;
        if (Object.keys(rest).length) return [];
        // A point of an outline lies in the plane of its site.
        return w !== undefined ? [x, y, z, w] : [x, y ?? 0, z];
      })();
  return (list.length === 3 || list.length === 4) && list.every((n) => typeof n === "number")
    ? (list as readonly number[])
    : null;
}
