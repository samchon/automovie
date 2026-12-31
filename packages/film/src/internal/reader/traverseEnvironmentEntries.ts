import {
  AutoMovieGeometryMath,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieChoiceCondition,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentEntryPlaced,
  IAutoMoviePartSpace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const DEG_TO_RAD: number = Math.PI / 180;

/**
 * Evaluate an entry's `when` choice condition against active choices using the
 * same semantics as Geometry's `holdsChoice` (an axis without a chosen value
 * fails; every listed test must match).
 */
function holdsEntryChoice(
  chosen: Readonly<Record<string, string>>,
  when:
    | IAutoMovieChoiceCondition
    | readonly IAutoMovieChoiceCondition[]
    | undefined,
): boolean {
  if (!when) return true;
  const tests: readonly IAutoMovieChoiceCondition[] = "axis" in when
    ? [when]
    : when;
  for (const { axis, option } of tests) {
    if (!Object.hasOwn(chosen, axis)) return false;
    const current: string = chosen[axis]!;
    if (typeof option === "string") {
      if (current !== option) return false;
    } else if (!option.includes(current)) {
      return false;
    }
  }
  return true;
}

function axisQuaternion(
  axis: "x" | "y" | "z",
  degrees: number,
): IAutoMovieQuaternion {
  const halfRad: number = (degrees * DEG_TO_RAD) / 2;
  const s: number = AutoMovieGeometryMath.sin(halfRad);
  const c: number = AutoMovieGeometryMath.cos(halfRad);
  if (axis === "x") return { x: s, y: 0, z: 0, w: c };
  if (axis === "y") return { x: 0, y: s, z: 0, w: c };
  return { x: 0, y: 0, z: s, w: c };
}

function basisToQuaternion(
  xAxis: IAutoMovieVector3,
  yAxis: IAutoMovieVector3,
  zAxis: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const m00: number = xAxis.x;
  const m01: number = yAxis.x;
  const m02: number = zAxis.x;
  const m10: number = xAxis.y;
  const m11: number = yAxis.y;
  const m12: number = zAxis.y;
  const m20: number = xAxis.z;
  const m21: number = yAxis.z;
  const m22: number = zAxis.z;
  const trace: number = m00 + m11 + m22;
  if (trace > 0) {
    const s: number = Math.sqrt(trace + 1) * 2;
    return AutoMovieGeometryQuaternion.normalize({
      w: 0.25 * s,
      x: (m21 - m12) / s,
      y: (m02 - m20) / s,
      z: (m10 - m01) / s,
    });
  }
  if (m00 > m11 && m00 > m22) {
    const s: number = Math.sqrt(1 + m00 - m11 - m22) * 2;
    return AutoMovieGeometryQuaternion.normalize({
      w: (m21 - m12) / s,
      x: 0.25 * s,
      y: (m01 + m10) / s,
      z: (m02 + m20) / s,
    });
  }
  if (m11 > m22) {
    const s: number = Math.sqrt(1 + m11 - m00 - m22) * 2;
    return AutoMovieGeometryQuaternion.normalize({
      w: (m02 - m20) / s,
      x: (m01 + m10) / s,
      y: 0.25 * s,
      z: (m12 + m21) / s,
    });
  }
  const s: number = Math.sqrt(1 + m22 - m00 - m11) * 2;
  return AutoMovieGeometryQuaternion.normalize({
    w: (m10 - m01) / s,
    x: (m02 + m20) / s,
    y: (m12 + m21) / s,
    z: 0.25 * s,
  });
}

function nonEmptyPath(
  prefix: readonly string[],
  tail: readonly string[],
): readonly [string, ...string[]] {
  if (prefix.length > 0) {
    return [prefix[0]!, ...prefix.slice(1), ...tail];
  }
  return [tail[0]!, ...tail.slice(1)];
}

function tupleVector(raw: unknown): IAutoMovieVector3 | null {
  if (!Array.isArray(raw) || raw.length < 3) return null;
  const x: unknown = raw[0];
  const y: unknown = raw[1];
  const z: unknown = raw[2];
  if (typeof x !== "number" || typeof y !== "number" || typeof z !== "number") {
    return null;
  }
  return { x, y, z };
}

function resolveDeclaredFrame(
  raw: unknown,
  scale: number,
): IAutoMovieRigidTransform {
  if (typeof raw !== "object" || raw === null) return IDENTITY_FRAME;
  const rec = raw as Record<string, unknown>;
  if (
    typeof rec.position === "object" &&
    rec.position !== null &&
    typeof rec.rotation === "object" &&
    rec.rotation !== null
  ) {
    const pos = rec.position as IAutoMovieVector3;
    const rot = rec.rotation as IAutoMovieQuaternion;
    return {
      position: {
        x: pos.x * scale,
        y: pos.y * scale,
        z: pos.z * scale,
      },
      rotation: AutoMovieGeometryQuaternion.normalize(rot),
    };
  }
  const pos: IAutoMovieVector3 = tupleVector(rec.xyz) ?? IDENTITY_FRAME.position;
  const scaledPos: IAutoMovieVector3 = {
    x: pos.x * scale,
    y: pos.y * scale,
    z: pos.z * scale,
  };
  if (Array.isArray(rec.xyzw) && rec.xyzw.length >= 4) {
    const [qx, qy, qz, qw] = rec.xyzw as readonly unknown[];
    if (
      typeof qx === "number" &&
      typeof qy === "number" &&
      typeof qz === "number" &&
      typeof qw === "number"
    ) {
      return {
        position: scaledPos,
        rotation: AutoMovieGeometryQuaternion.normalize({
          x: qx,
          y: qy,
          z: qz,
          w: qw,
        }),
      };
    }
  }
  if (rec.type === "turns" && Array.isArray(rec.turns)) {
    let q: IAutoMovieQuaternion = IDENTITY_FRAME.rotation;
    for (const turn of rec.turns) {
      if (typeof turn !== "object" || turn === null) continue;
      const t = turn as { readonly axis?: unknown; readonly degrees?: unknown };
      if (
        (t.axis === "x" || t.axis === "y" || t.axis === "z") &&
        typeof t.degrees === "number"
      ) {
        q = AutoMovieGeometryQuaternion.normalize(
          AutoMovieGeometryQuaternion.multiply(q, axisQuaternion(t.axis, t.degrees)),
        );
      }
    }
    return { position: scaledPos, rotation: q };
  }
  if (rec.type === "facing") {
    const out = tupleVector(rec.out);
    if (out !== null) {
      const outLen: number = AutoMovieGeometryVector3.length(out);
      if (outLen > 0) {
        const yAxis: IAutoMovieVector3 = {
          x: out.x / outLen,
          y: out.y / outLen,
          z: out.z / outLen,
        };
        const rawAlong: IAutoMovieVector3 = tupleVector(rec.along) ?? {
          x: 1,
          y: 0,
          z: 0,
        };
        const dot: number =
          rawAlong.x * yAxis.x + rawAlong.y * yAxis.y + rawAlong.z * yAxis.z;
        const perp: IAutoMovieVector3 = {
          x: rawAlong.x - dot * yAxis.x,
          y: rawAlong.y - dot * yAxis.y,
          z: rawAlong.z - dot * yAxis.z,
        };
        const perpLen: number = AutoMovieGeometryVector3.length(perp);
        if (perpLen > 0) {
          const xAxis: IAutoMovieVector3 = {
            x: perp.x / perpLen,
            y: perp.y / perpLen,
            z: perp.z / perpLen,
          };
          const zAxis: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
            xAxis,
            yAxis,
          );
          return {
            position: scaledPos,
            rotation: basisToQuaternion(xAxis, yAxis, zAxis),
          };
        }
      }
    }
  }
  return { position: scaledPos, rotation: IDENTITY_FRAME.rotation };
}

function resolvePlaceOffset(
  place: unknown,
  scale: number,
): IAutoMovieRigidTransform {
  if (typeof place !== "object" || place === null) return IDENTITY_FRAME;
  const rec = place as {
    readonly offset?: IAutoMovieVector3;
    readonly turn?: IAutoMovieQuaternion;
  };
  const off: IAutoMovieVector3 = rec.offset ?? IDENTITY_FRAME.position;
  const rot: IAutoMovieQuaternion = rec.turn ?? IDENTITY_FRAME.rotation;
  return {
    position: {
      x: (typeof off.x === "number" ? off.x : 0) * scale,
      y: (typeof off.y === "number" ? off.y : 0) * scale,
      z: (typeof off.z === "number" ? off.z : 0) * scale,
    },
    rotation: AutoMovieGeometryQuaternion.normalize(rot),
  };
}

interface IVisitedEnvironmentEntry {
  readonly entry: IAutoMovieEnvironmentEntryPlaced;
  readonly pathPrefix: readonly string[];
  readonly path: readonly [string, ...string[]];
  readonly worldFrame: IAutoMovieRigidTransform;
  readonly scale: number;
  readonly choices: Readonly<Record<string, string>>;
}

/**
 * Walk every active `place` entry across both `decl.entries` and nested
 * `decl.space` (`layout.entries`, `children`, `repeat.keys`/`byKey`), honoring
 * `when` choice conditions and composing world frames and uniform child scale.
 */
export function traverseEnvironmentEntries(
  decl: Pick<
    IAutoMovieEnvironmentDeclaration,
    "entries" | "frame" | "choices" | "space"
  >,
  visit: (visited: IVisitedEnvironmentEntry) => void,
): void {
  const rootFrame: IAutoMovieRigidTransform = decl.frame ?? IDENTITY_FRAME;
  const rootChoices: Readonly<Record<string, string>> = decl.choices ?? {};

  function visitEntryList(
    entries: readonly unknown[],
    pathPrefix: readonly string[],
    parentFrame: IAutoMovieRigidTransform,
    scale: number,
    choices: Readonly<Record<string, string>>,
  ): void {
    const compose = AutoMovieGeometryRigidTransform.prepareCompose(parentFrame);
    for (const raw of entries) {
      if (typeof raw !== "object" || raw === null) continue;
      const entry = raw as IAutoMovieEnvironmentEntry;
      if (entry.type !== "place") continue;
      if (!holdsEntryChoice(choices, entry.when)) continue;
      const localFrame: IAutoMovieRigidTransform = resolvePlaceOffset(
        entry.place,
        scale,
      );
      const worldFrame: IAutoMovieRigidTransform = compose(localFrame);
      const path: readonly [string, ...string[]] = nonEmptyPath(pathPrefix, [
        entry.id,
      ]);
      visit({
        entry,
        pathPrefix,
        path,
        worldFrame,
        scale,
        choices,
      });
    }
  }

  function visitSpace(
    space: IAutoMoviePartSpace,
    pathPrefix: readonly string[],
    spaceFrame: IAutoMovieRigidTransform,
    scale: number,
    inheritedChoices: Readonly<Record<string, string>>,
  ): void {
    const layout = space.layout;
    const activeChoices: Readonly<Record<string, string>> =
      layout?.choices !== undefined
        ? { ...inheritedChoices, ...layout.choices }
        : inheritedChoices;
    if (layout !== undefined) {
      const layoutFrame: IAutoMovieRigidTransform =
        layout.frame !== undefined
          ? AutoMovieGeometryRigidTransform.prepareCompose(spaceFrame)(
              resolveDeclaredFrame(layout.frame, scale),
            )
          : spaceFrame;
      visitEntryList(
        layout.entries,
        pathPrefix,
        layoutFrame,
        scale,
        activeChoices,
      );
    }
    const composeParent =
      AutoMovieGeometryRigidTransform.prepareCompose(spaceFrame);
    for (const child of space.children ?? []) {
      const childScale: number =
        typeof child.scale === "number" && child.scale > 0
          ? scale * child.scale
          : scale;
      if ("repeat" in child && child.repeat !== undefined) {
        const repeat = child.repeat;
        const keys: readonly string[] =
          repeat.keys ??
          (typeof repeat.count === "number" && repeat.count > 0
            ? Array.from(
                { length: Math.floor(repeat.count) },
                (_, i): string => `${repeat.keyPrefix ?? ""}${i}`,
              )
            : []);
        for (const key of keys) {
          const override =
            repeat.byKey !== undefined && Object.hasOwn(repeat.byKey, key)
              ? repeat.byKey[key]
              : undefined;
          visitSpace(
            override?.space ?? child.space,
            [...pathPrefix, child.name, key],
            spaceFrame,
            childScale,
            activeChoices,
          );
        }
        continue;
      }
      const localChild: IAutoMovieRigidTransform =
        "frame" in child && child.frame !== undefined
          ? resolveDeclaredFrame(child.frame, scale)
          : "place" in child && child.place !== undefined
            ? resolvePlaceOffset(child.place, scale)
            : IDENTITY_FRAME;
      visitSpace(
        child.space,
        [...pathPrefix, child.name],
        composeParent(localChild),
        childScale,
        activeChoices,
      );
    }
  }

  visitEntryList(decl.entries, [], rootFrame, 1, rootChoices);
  if (decl.space !== undefined) {
    // Prefer Geometry's authoritative part-space layout expansion when available so
    // grid/line/radial repeats, port mounts, turned child frames, and literal-slash
    // member keys match Geometry/Compiler occurrence frames exactly (#8930).
    const scaleBySpaceKey = new Map<string, number>();
    const collectScales = (
      space: IAutoMoviePartSpace,
      pathPrefix: readonly string[],
      scale: number,
    ): void => {
      scaleBySpaceKey.set(JSON.stringify(pathPrefix), scale);
      for (const child of space.children ?? []) {
        const childScale: number =
          typeof child.scale === "number" && child.scale > 0
            ? scale * child.scale
            : scale;
        if ("repeat" in child && child.repeat !== undefined) {
          const repeat = child.repeat;
          const keys: readonly string[] =
            repeat.keys ??
            (typeof repeat.count === "number" && repeat.count > 0
              ? Array.from(
                  { length: Math.floor(repeat.count) },
                  (_, i): string => `${repeat.keyPrefix ?? ""}${i}`,
                )
              : []);
          for (const key of keys) {
            const override =
              repeat.byKey !== undefined && Object.hasOwn(repeat.byKey, key)
                ? repeat.byKey[key]
                : undefined;
            collectScales(
              override?.space ?? child.space,
              [...pathPrefix, child.name, key],
              childScale,
            );
          }
          continue;
        }
        collectScales(child.space, [...pathPrefix, child.name], childScale);
      }
    };
    collectScales(decl.space, [], 1);

    let resolvedLayouts:
      | readonly {
          readonly path: readonly string[];
          readonly layout: IAutoMovieEnvironmentDeclaration;
        }[]
      | null = null;
    try {
      const resolved = AutoMovieGeometryModel.resolvePartSpace({
        space: decl.space,
        mass: "omit",
      });
      if (resolved.value !== null && resolved.value.layouts.length > 0) {
        resolvedLayouts = resolved.value.layouts;
      }
    } catch {
      resolvedLayouts = null;
    }

    if (resolvedLayouts !== null) {
      const composeRoot =
        AutoMovieGeometryRigidTransform.prepareCompose(rootFrame);
      for (const item of resolvedLayouts) {
        const layout = item.layout;
        const activeChoices: Readonly<Record<string, string>> =
          layout.choices !== undefined
            ? { ...rootChoices, ...layout.choices }
            : rootChoices;
        const layoutFrame: IAutoMovieRigidTransform =
          layout.frame !== undefined
            ? composeRoot(layout.frame)
            : rootFrame;
        const scale: number =
          scaleBySpaceKey.get(JSON.stringify(item.path)) ?? 1;
        visitEntryList(
          layout.entries,
          item.path,
          layoutFrame,
          scale,
          activeChoices,
        );
      }
    } else {
      visitSpace(decl.space, [], rootFrame, 1, rootChoices);
    }
  }
}

/**
 * Collect `minimumViewingDistance` limits from root entries AND nested/repeated
 * `space` layouts for `#8923` without discarding multi-segment or repeated paths.
 */
function collectBackdropLimits(
  entries: readonly unknown[] | undefined,
  space: unknown,
): {
  readonly exact: Map<string, number>;
  readonly patterns: readonly {
    readonly segments: readonly (string | null)[];
    readonly limit: number;
  }[];
} {
  const exact: Map<string, number> = new Map();
  const patterns: {
    readonly segments: readonly (string | null)[];
    readonly limit: number;
  }[] = [];

  function scanEntries(
    list: readonly unknown[] | undefined,
    prefix: readonly (string | null)[],
  ): void {
    if (!list?.length) return;
    const hasWildcard: boolean = prefix.some((s) => s === null);
    for (const raw of list) {
      if (typeof raw !== "object" || raw === null) continue;
      const entry = raw as {
        readonly id?: unknown;
        readonly content?: {
          readonly type?: unknown;
          readonly minimumViewingDistance?: unknown;
        };
      };
      if (
        typeof entry.id !== "string" ||
        entry.content?.type !== "object" ||
        typeof entry.content.minimumViewingDistance !== "number" ||
        entry.content.minimumViewingDistance <= 0
      ) {
        continue;
      }
      const limit: number = entry.content.minimumViewingDistance;
      if (hasWildcard) {
        patterns.push({ segments: [...prefix, entry.id], limit });
      } else {
        const concrete = [...(prefix as readonly string[]), entry.id];
        exact.set(JSON.stringify(concrete), limit);
        if (concrete.length === 1) {
          exact.set(entry.id, limit);
        }
      }
    }
  }

  function scanSpace(
    node: {
      readonly layout?: { readonly entries?: readonly unknown[] };
      readonly children?: readonly {
        readonly name: string;
        readonly space: unknown;
        readonly repeat?: {
          readonly keys?: readonly string[];
          readonly byKey?: Readonly<
            Record<string, { readonly space?: unknown }>
          >;
        };
      }[];
    },
    prefix: readonly (string | null)[],
  ): void {
    scanEntries(node.layout?.entries, prefix);
    for (const child of node.children ?? []) {
      if (child.repeat !== undefined) {
        const repeat = child.repeat;
        if (repeat.keys !== undefined) {
          for (const key of repeat.keys) {
            const override =
              repeat.byKey !== undefined && Object.hasOwn(repeat.byKey, key)
                ? repeat.byKey[key]
                : undefined;
            const target = override?.space ?? child.space;
            if (typeof target === "object" && target !== null) {
              scanSpace(target as typeof node, [...prefix, child.name, key]);
            }
          }
        } else {
          // Generated keys: record explicit per-key overrides first, then wildcard fallback.
          if (repeat.byKey !== undefined) {
            for (const key of Object.keys(repeat.byKey)) {
              const override = repeat.byKey[key];
              if (
                override?.space !== undefined &&
                typeof override.space === "object" &&
                override.space !== null
              ) {
                scanSpace(override.space as typeof node, [
                  ...prefix,
                  child.name,
                  key,
                ]);
              }
            }
          }
          if (typeof child.space === "object" && child.space !== null) {
            scanSpace(child.space as typeof node, [...prefix, child.name, null]);
          }
        }
      } else if (typeof child.space === "object" && child.space !== null) {
        scanSpace(child.space as typeof node, [...prefix, child.name]);
      }
    }
  }

  scanEntries(entries, []);
  if (typeof space === "object" && space !== null) {
    scanSpace(
      space as Parameters<typeof scanSpace>[0],
      [],
    );
  }
  return { exact, patterns };
}

export namespace traverseEnvironmentEntries {
  export type IVisited = IVisitedEnvironmentEntry;
  export const holdsChoice = holdsEntryChoice;
  export const backdropLimits = collectBackdropLimits;
}
