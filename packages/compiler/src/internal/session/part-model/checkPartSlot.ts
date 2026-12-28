import {
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerRegistry,
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartSlot,
  IAutoMoviePartSpace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

const SIZE_EPSILON: number = 1e-9;

export interface ISlotCheckOutcome {
  readonly compiled: IAutoMovieGeometryPartCompiled;
  readonly mountPort: IAutoMovieGeometryPartCompiled.IPort | undefined;
  readonly errors: readonly Finding[];
}

export type MeasureSlotExtent = (
  compiled: IAutoMovieGeometryPartCompiled,
  relativeRotation: IAutoMovieQuaternion,
) => IAutoMovieModelProducts.IExtent | null;

/**
 * Create a per-space extent measurement cache keyed by `(resolved geometry identity,
 * canonical relative rotation to slot axes)` so equal geometry at equal orientation measures
 * once across any number of slots while distinct turns measure separately.
 */
export function createSlotExtentCache(): MeasureSlotExtent {
  const geomIds: WeakMap<IAutoMovieGeometry, number> = new WeakMap();
  let nextGeomId: number = 1;
  const extentCache: Map<string, IAutoMovieModelProducts.IExtent | null> = new Map();

  const idOf = (geom: IAutoMovieGeometry): number => {
    let id: number | undefined = geomIds.get(geom);
    if (id === undefined) {
      id = nextGeomId++;
      geomIds.set(geom, id);
    }
    return id;
  };

  return (compiled, relativeRotation) => {
    const parts = compiled.scene.parts;
    if (parts.length === 0) return null;
    const rotKey: string = canonicalQuaternionKey(relativeRotation);
    const geomKey: string = parts
      .map((part) => {
        const t = part.transform;
        const pos = t ? `${roundKey(t.translation.x)},${roundKey(t.translation.y)},${roundKey(t.translation.z)}` : "0,0,0";
        const rot = t ? canonicalQuaternionKey(t.rotation) : "0,0,0,1";
        return `${idOf(part.geometry)}@${pos}|${rot}`;
      })
      .join(";");
    const cacheKey: string = `${geomKey}#${rotKey}`;
    if (extentCache.has(cacheKey)) return extentCache.get(cacheKey)!;

    const rotFrame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: relativeRotation,
    };
    const isIdentity: boolean =
      Math.abs(relativeRotation.x) <= 1e-12 &&
      Math.abs(relativeRotation.y) <= 1e-12 &&
      Math.abs(relativeRotation.z) <= 1e-12 &&
      Math.abs(Math.abs(relativeRotation.w) - 1) <= 1e-12;
    const measuredParts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[] = isIdentity
      ? parts
      : parts.map((part) => {
          const base: IAutoMovieRigidTransform = part.transform
            ? { position: part.transform.translation, rotation: part.transform.rotation }
            : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
          const composed = AutoMovieGeometryRigidTransform.prepareCompose(rotFrame)(base);
          return {
            geometry: part.geometry,
            transform: {
              translation: composed.position,
              rotation: composed.rotation,
              scale: part.transform?.scale ?? { x: 1, y: 1, z: 1 },
            },
          };
        });
    const extent: IAutoMovieModelProducts.IExtent = AutoMovieGeometryModel.restExtent(measuredParts);
    extentCache.set(cacheKey, extent);
    return extent;
  };
}

/**
 * Validate a filling against a slot's declared capability and size demand, applying exact
 * caller-authored name mappings (`slot.names`) without fuzzy matching and reading geometry
 * only when `demand.maxSize` states at least one bound.
 */
export function checkPartSlot(
  compiled: IAutoMovieGeometryPartCompiled,
  slot: IAutoMoviePartSlot,
  localRotation: IAutoMovieQuaternion,
  at: Path,
  measureExtent: MeasureSlotExtent,
): ISlotCheckOutcome {
  const errors: Finding[] = [];
  const demand = slot.demand;
  const names = slot.names;
  let mountPort: IAutoMovieGeometryPartCompiled.IPort | undefined;

  if (demand !== undefined) {
    // 1. Mount port check.
    if (demand.mount !== undefined) {
      const targetName: string = names?.ports && Object.hasOwn(names.ports, demand.mount)
        ? names.ports[demand.mount]!
        : demand.mount;
      if (Object.hasOwn(compiled.ports, targetName)) {
        mountPort = compiled.ports[targetName]!;
      } else {
        const available: readonly string[] = Object.keys(compiled.ports);
        errors.push(
          slotFinding(
            "reference",
            [...at, "slot", "demand", "mount"],
            targetName,
            `A published port matching slot mount "${demand.mount}"`,
            `Slot mount "${demand.mount}" requires port "${targetName}", which is not published by this filling. Published ports: ${listNames(available)}.`,
            "Map an existing port in slot.names.ports or supply a filling that publishes the demanded mount port.",
            available,
          ),
        );
      }
    }

    // 2. Demanded ports check.
    if (demand.ports !== undefined) {
      const available: readonly string[] = Object.keys(compiled.ports);
      for (const [role, req] of Object.entries(demand.ports)) {
        const targetName: string = names?.ports && Object.hasOwn(names.ports, role)
          ? names.ports[role]!
          : role;
        if (!Object.hasOwn(compiled.ports, targetName)) {
          // Avoid duplicate missing error if already reported as missing mount with the exact same role.
          if (role === demand.mount) continue;
          errors.push(
            slotFinding(
              "reference",
              [...at, "slot", "demand", "ports", role],
              targetName,
              `A published port matching slot role "${role}"`,
              `Slot port "${role}" requires port "${targetName}", which is not published by this filling. Published ports: ${listNames(available)}.`,
              "Map an existing port in slot.names.ports or supply a filling that publishes the demanded port.",
              available,
            ),
          );
          continue;
        }
        const port = compiled.ports[targetName]!;
        if (req.accepts !== undefined && !portAcceptsMatches(port.accepts, req.accepts)) {
          errors.push(
            slotFinding(
              "conflict",
              [...at, "slot", "demand", "ports", role, "accepts"],
              port.accepts,
              `A port accepting "${req.accepts}"`,
              `Slot port "${role}" (mapped to "${targetName}") requires accepts "${req.accepts}", but filling port accepts "${port.accepts}".`,
              `Supply a filling whose port "${targetName}" accepts "${req.accepts}".`,
            ),
          );
        }
      }
    }

    // 3. Demanded sites check.
    if (demand.sites !== undefined) {
      const available: readonly string[] = Object.keys(compiled.sites);
      for (const [role, req] of Object.entries(demand.sites)) {
        const targetName: string = names?.sites && Object.hasOwn(names.sites, role)
          ? names.sites[role]!
          : role;
        if (!Object.hasOwn(compiled.sites, targetName)) {
          errors.push(
            slotFinding(
              "reference",
              [...at, "slot", "demand", "sites", role],
              targetName,
              `A published site matching slot role "${role}"`,
              `Slot site "${role}" requires site "${targetName}", which is not published by this filling. Published sites: ${listNames(available)}.`,
              "Map an existing site in slot.names.sites or supply a filling that publishes the demanded site.",
              available,
            ),
          );
          continue;
        }
        const site = compiled.sites[targetName]!;
        const actualSurface = site.surface?.type;
        if (req.surface !== undefined && actualSurface !== req.surface) {
          errors.push(
            slotFinding(
              "conflict",
              [...at, "slot", "demand", "sites", role, "surface"],
              actualSurface ?? null,
              `A site with surface "${req.surface}"`,
              `Slot site "${role}" (mapped to "${targetName}") requires surface "${req.surface}", but filling site has "${actualSurface ?? "none"}".`,
              `Supply a filling whose site "${targetName}" has surface "${req.surface}".`,
            ),
          );
        }
      }
    }

    // 4. Demanded controls check.
    if (demand.controls !== undefined) {
      const available: readonly string[] = Object.keys(compiled.controls);
      for (const [role, req] of Object.entries(demand.controls)) {
        const targetName: string = names?.controls && Object.hasOwn(names.controls, role)
          ? names.controls[role]!
          : role;
        if (!Object.hasOwn(compiled.controls, targetName)) {
          errors.push(
            slotFinding(
              "reference",
              [...at, "slot", "demand", "controls", role],
              targetName,
              `A published control matching slot role "${role}"`,
              `Slot control "${role}" requires control "${targetName}", which is not published by this filling. Published controls: ${listNames(available)}.`,
              "Map an existing control in slot.names.controls or supply a filling that publishes the demanded control.",
              available,
            ),
          );
          continue;
        }
        const control = compiled.controls[targetName]!;
        if (req.unit !== undefined && !sameSlotUnit(control.unit, req.unit)) {
          errors.push(
            slotFinding(
              "conflict",
              [...at, "slot", "demand", "controls", role, "unit"],
              control.unit,
              `A control with unit "${req.unit}"`,
              `Slot control "${role}" (mapped to "${targetName}") requires unit "${req.unit}", but filling control has unit "${control.unit}".`,
              `Supply a filling whose control "${targetName}" uses unit "${req.unit}".`,
            ),
          );
        }
      }
    }

    // 5. Demanded maxSize check (reads geometry ONLY when at least one axis bound is stated).
    const maxSize = demand.maxSize;
    if (maxSize !== undefined) {
      const axes: readonly (readonly ["x" | "y" | "z", number])[] = (["x", "y", "z"] as const).flatMap(
        (axis) => {
          const bound = maxSize[axis];
          return typeof bound === "number" ? [[axis, bound] as const] : [];
        },
      );
      if (axes.length > 0) {
        const relativeRotation: IAutoMovieQuaternion = mountPort
          ? AutoMovieGeometryQuaternion.multiply(
              localRotation,
              AutoMovieGeometryQuaternion.inverse(mountPort.restFrame.rotation),
            )
          : localRotation;
        const extent = measureExtent(compiled, relativeRotation);
        if (extent !== null) {
          const spans: Readonly<Record<"x" | "y" | "z", number>> = {
            x: extent.max.x - extent.min.x,
            y: extent.max.y - extent.min.y,
            z: extent.max.z - extent.min.z,
          };
          for (const [axis, bound] of axes) {
            const measured: number = spans[axis];
            if (measured > bound + SIZE_EPSILON) {
              errors.push(
                slotFinding(
                  "range",
                  [...at, "slot", "demand", "maxSize", axis],
                  measured,
                  `At most ${formatMetres(bound)} m along slot ${axis.toUpperCase()}`,
                  `Filling extent along slot ${axis.toUpperCase()} is ${formatMetres(measured)} m, exceeding slot bound ${formatMetres(bound)} m.`,
                  `Supply a filling within ${formatMetres(bound)} m along ${axis.toUpperCase()} or widen the slot bound.`,
                ),
              );
            }
          }
        }
      }
    }
  }

  const mapped: IAutoMovieGeometryPartCompiled = names ? remapCompiledNames(compiled, names) : compiled;
  return { compiled: mapped, mountPort, errors };
}

/**
 * Apply slot demand checks, name remappings and mount-port alignment across all placements of
 * a resolved part space, sharing rotated extent measurements across equal `(geometry, rotation)` pairs.
 */
export function applySpaceSlots(
  space: IAutoMoviePartSpace,
  resolved: IAutoMovieGeometryPartSpaceCompiled,
  measureExtent: MeasureSlotExtent,
): {
  readonly compiled: IAutoMovieGeometryPartSpaceCompiled;
  readonly errors: readonly Finding[];
} {
  interface ISlotEntry {
    readonly slot: IAutoMoviePartSlot;
    readonly at: Path;
  }
  const slotByPath: Map<string, ISlotEntry> = new Map();
  const collect = (
    current: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    active: Set<IAutoMoviePartSpace>,
  ): void => {
    if (active.has(current)) return;
    active.add(current);
    for (const [i, place] of current.places.entries()) {
      const slot = place.use.slot;
      if (slot !== undefined) {
        if (place.use.copies === undefined) {
          slotByPath.set(JSON.stringify([...spacePath, place.name]), {
            slot,
            at: [...source, "places", i, "use"],
          });
        } else {
          for (const [j, copy] of place.use.copies.entries()) {
            slotByPath.set(JSON.stringify([...spacePath, place.name, copy.key]), {
              slot,
              at: [...source, "places", i, "use", "copies", j],
            });
          }
        }
      }
    }
    for (const [i, child] of (current.children ?? []).entries()) {
      collect(child.space, [...spacePath, child.name], [...source, "children", i, "space"], active);
    }
    active.delete(current);
  };
  collect(space, [], [], new Set());
  if (slotByPath.size === 0) return { compiled: resolved, errors: [] };

  const errors: Finding[] = [];
  let changed: boolean = false;
  const staticTransforms: Map<string, IAutoMovieTransform> = new Map();
  const occurrences = resolved.occurrences.map((occurrence) => {
    const key: string = JSON.stringify(occurrence.path);
    const entry = slotByPath.get(key);
    if (entry === undefined) return occurrence;
    const outcome = checkPartSlot(
      occurrence.compiled,
      entry.slot,
      occurrence.worldFrame.rotation,
      entry.at,
      measureExtent,
    );
    if (outcome.errors.length > 0) errors.push(...outcome.errors);
    let nextWorldFrame: IAutoMovieTransform = occurrence.worldFrame;
    let nextPartFrame = occurrence.partFrame;
    if (outcome.mountPort !== undefined) {
      const mountRigid: IAutoMovieRigidTransform = {
        position: outcome.mountPort.restFrame.translation,
        rotation: outcome.mountPort.restFrame.rotation,
      };
      const invMount = AutoMovieGeometryRigidTransform.inverse(mountRigid);
      const composed = AutoMovieGeometryRigidTransform.prepareCompose({
        position: occurrence.worldFrame.translation,
        rotation: occurrence.worldFrame.rotation,
      })(invMount);
      nextWorldFrame = {
        translation: composed.position,
        rotation: composed.rotation,
        scale: occurrence.worldFrame.scale,
      };
      nextPartFrame = {
        xyz: [composed.position.x, composed.position.y, composed.position.z],
        xyzw: [composed.rotation.x, composed.rotation.y, composed.rotation.z, composed.rotation.w],
      };
      if (occurrence.activeStatic) staticTransforms.set(key, nextWorldFrame);
      changed = true;
    }
    if (outcome.compiled !== occurrence.compiled) changed = true;
    if (outcome.compiled === occurrence.compiled && nextWorldFrame === occurrence.worldFrame)
      return occurrence;
    return {
      ...occurrence,
      worldFrame: nextWorldFrame,
      partFrame: nextPartFrame,
      compiled: outcome.compiled,
    };
  });

  if (!changed) return { compiled: resolved, errors };
  const staticParts = staticTransforms.size === 0
    ? resolved.staticParts
    : resolved.staticParts.map((part) => {
        const sep: number = part.id.indexOf(":");
        if (sep <= 0) return part;
        const prefix: string = part.id.slice(0, sep);
        const aligned = staticTransforms.get(prefix);
        if (aligned === undefined) return part;
        const occ = occurrences.find((o) => JSON.stringify(o.path) === prefix);
        if (occ === undefined) return part;
        const partId: string = part.id.slice(sep + 1);
        const orig = occ.compiled.scene.parts.find((p) => p.id === partId);
        const local: IAutoMovieRigidTransform = orig?.transform
          ? { position: orig.transform.translation, rotation: orig.transform.rotation }
          : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        const placed = AutoMovieGeometryRigidTransform.prepareCompose({
          position: aligned.translation,
          rotation: aligned.rotation,
        })(local);
        return {
          ...part,
          transform: {
            translation: placed.position,
            rotation: placed.rotation,
            scale: orig?.transform?.scale ?? { x: 1, y: 1, z: 1 },
          },
        };
      });
  return {
    compiled: { ...resolved, occurrences, staticParts },
    errors,
  };
}

function remapCompiledNames(
  compiled: IAutoMovieGeometryPartCompiled,
  names: IAutoMoviePartSlot.INames,
): IAutoMovieGeometryPartCompiled {
  const ports = remapRecord(compiled.ports, names.ports);
  const sites = remapRecord(compiled.sites, names.sites);
  const controls = remapRecord(compiled.controls, names.controls);
  if (ports === compiled.ports && sites === compiled.sites && controls === compiled.controls)
    return compiled;
  return { ...compiled, ports, sites, controls };
}

function remapRecord<Value>(
  source: Readonly<Record<string, Value>>,
  map: Readonly<Record<string, string>> | undefined,
): Readonly<Record<string, Value>> {
  if (map === undefined) return source;
  let changed: Record<string, Value> | undefined;
  for (const [role, target] of Object.entries(map)) {
    if (!Object.hasOwn(source, target)) continue;
    if (role === target && Object.hasOwn(source, role)) continue;
    changed ??= { ...source };
    changed[role] = source[target]!;
  }
  return changed ?? source;
}

function portAcceptsMatches(
  actual: "base" | "support" | "both",
  required: "base" | "support" | "both",
): boolean {
  if (required === "both") return actual === "both";
  return actual === "both" || actual === required;
}

function sameSlotUnit(actual: string, required: AutoMovieModelUnit): boolean {
  const norm = (u: string): string => (u === "deg" || u === "degrees" ? "degrees" : u);
  return norm(actual) === norm(required);
}

function canonicalQuaternionKey(q: IAutoMovieQuaternion): string {
  const len: number = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  let x: number = q.x / len;
  let y: number = q.y / len;
  let z: number = q.z / len;
  let w: number = q.w / len;
  // Canonicalize hemisphere (`q` and `-q` represent the same rotation).
  const firstNonZero: number =
    Math.abs(w) > 1e-12 ? w : Math.abs(x) > 1e-12 ? x : Math.abs(y) > 1e-12 ? y : z;
  if (firstNonZero < 0) {
    x = -x;
    y = -y;
    z = -z;
    w = -w;
  }
  return `${roundKey(x)},${roundKey(y)},${roundKey(z)},${roundKey(w)}`;
}

function roundKey(n: number): number {
  const r: number = Math.round(n * 1e9) / 1e9;
  return Object.is(r, -0) ? 0 : r;
}

function formatMetres(n: number): string {
  return String(Number(n.toFixed(6)));
}

function listNames(names: readonly string[]): string {
  return names.length > 0 ? names.join(", ") : "none";
}

function slotFinding(
  kind: IAutoMovieModelReader.Finding,
  segments: Path,
  value: string | number | null,
  expected: string,
  reason: string,
  fix: string,
  alternatives?: readonly string[],
): Finding {
  return {
    domain: "compiler",
    producer: "partModel.slot",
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
    ...(alternatives !== undefined
      ? { feasible: { kind: "alternatives" as const, values: alternatives } }
      : {}),
  };
}
