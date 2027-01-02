import {
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelPlace,
  IAutoMovieModelReader,
  IAutoMoviePartSlot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { setOwnProperty } from "../../records/setOwnProperty";
import type { ISlotCheckOutcome } from "./ISlotCheckOutcome";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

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
  measureExtent: ReturnType<typeof AutoMovieGeometryModel.prepareSlotExtent>,
  mapped?: IAutoMovieGeometryPartCompiled,
): ISlotCheckOutcome {
  const errors: Finding[] = [];
  const mount = slot.demand?.mount;
  const ports = slot.names?.ports;
  const target = mount !== undefined && ports && Object.hasOwn(ports, mount) ? ports[mount] : mount;
  const mountPort = target !== undefined && Object.hasOwn(compiled.ports, target)
    ? compiled.ports[target] : undefined;
  // Prior bounds use the same receiving frame. An empty filling measures null.
  let spans: ReturnType<typeof AutoMovieGeometryModel.slotSpans> | null | undefined;
  for (const [index, constraint] of (slot.prior ?? []).entries())
    check(constraint, [...at, "slot", "prior", index]);
  check(slot, [...at, "slot"]);
  mapped ??= slot.names ? remapCompiledNames(compiled, slot.names) : compiled;
  return { source: compiled, compiled: mapped, mountPort, errors };

  function check({ demand, names }: IAutoMoviePartSlot, path: Path): void {
    if (!demand) return;
    let publishedPorts: readonly string[] | undefined;
    // 1. Mount port check.
    if (demand.mount !== undefined) {
      const targetName: string = names?.ports && Object.hasOwn(names.ports, demand.mount)
        ? names.ports[demand.mount]!
        : demand.mount;
      if (!Object.hasOwn(compiled.ports, targetName)) {
        const available = Object.keys(compiled.ports);
        publishedPorts = available;
        errors.push(
          slotFinding(
            "reference",
            [...path, "demand", "mount"],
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
      for (const [role, req] of Object.entries(demand.ports)) {
        const targetName: string = names?.ports && Object.hasOwn(names.ports, role)
          ? names.ports[role]!
          : role;
        if (!Object.hasOwn(compiled.ports, targetName)) {
          // Avoid duplicate missing error if already reported as missing mount with the exact same role.
          if (role === demand.mount) continue;
          publishedPorts ??= Object.keys(compiled.ports);
          const available = publishedPorts;
          errors.push(
            slotFinding(
              "reference",
              [...path, "demand", "ports", role],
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
              [...path, "demand", "ports", role, "accepts"],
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
      let available: readonly string[] | undefined;
      let sceneIndex: ReturnType<typeof indexAffordances> | undefined;
      let modelIndex: ReturnType<typeof indexAffordances> | undefined;
      for (const [role, req] of Object.entries(demand.sites)) {
        const targetName: string = names?.sites && Object.hasOwn(names.sites, role)
          ? names.sites[role]!
          : role;
        if (!Object.hasOwn(compiled.sites, targetName)) {
          available ??= Object.keys(compiled.sites);
          errors.push(
            slotFinding(
              "reference",
              [...path, "demand", "sites", role],
              targetName,
              `A published site matching slot role "${role}"`,
              `Slot site "${role}" requires site "${targetName}", which is not published by this filling. Published sites: ${listNames(available)}.`,
              "Map an existing site in slot.names.sites or supply a filling that publishes the demanded site.",
              available,
            ),
          );
          continue;
        }
        if (req.surface === undefined) continue;
        const site = compiled.sites[targetName]!;
        const scene = compiled.scene.affordances;
        if (scene) sceneIndex ??= indexAffordances(scene);
        const sceneRow = sceneIndex?.(targetName);
        let affordance: IAutoMovieModelPlace | undefined;
        if (sceneRow !== undefined) affordance = scene![sceneRow];
        else {
          modelIndex ??= indexAffordances(compiled.model.affordances);
          const row = modelIndex(targetName);
          if (row !== undefined) affordance = compiled.model.affordances[row];
        }
        const actualSurface =
          affordance?.surface?.type ?? compiledSurfaceKind(site.surface);
        if (actualSurface !== req.surface) {
          errors.push(
            slotFinding(
              "conflict",
              [...path, "demand", "sites", role, "surface"],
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
      let available: readonly string[] | undefined;
      for (const [role, req] of Object.entries(demand.controls)) {
        const targetName: string = names?.controls && Object.hasOwn(names.controls, role)
          ? names.controls[role]!
          : role;
        if (!Object.hasOwn(compiled.controls, targetName)) {
          available ??= Object.keys(compiled.controls);
          errors.push(
            slotFinding(
              "reference",
              [...path, "demand", "controls", role],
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
              [...path, "demand", "controls", role, "unit"],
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
        if (spans === undefined) {
          const relativeRotation: IAutoMovieQuaternion = mountPort
            ? AutoMovieGeometryQuaternion.multiply(
                localRotation,
                AutoMovieGeometryQuaternion.inverse(mountPort.restFrame.rotation),
              )
            : localRotation;
          const extent = measureExtent(compiled, relativeRotation);
          spans = extent === null ? null : AutoMovieGeometryModel.slotSpans(extent);
        }
        if (spans !== null) {
          for (const [axis, bound] of axes) {
            const measured: number = spans[axis];
            if (measured > bound) {
              errors.push(
                slotFinding(
                  "range",
                  [...path, "demand", "maxSize", axis],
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
}

function remapCompiledNames(
  compiled: IAutoMovieGeometryPartCompiled,
  names: IAutoMoviePartSlot.INames,
): IAutoMovieGeometryPartCompiled {
  const ports = remapRecord(compiled.ports, names.ports);
  const sites = remapRecord(compiled.sites, names.sites);
  const controls = remapRecord(compiled.controls, names.controls);
  const aliases = sites === compiled.sites ? undefined : Object.fromEntries(
    Object.entries(names.sites ?? {}).filter(([role, target]) =>
      role !== target && Object.hasOwn(compiled.sites, target)),
  );
  let sceneJointIds = compiled.sceneJointIds;
  let sceneAffordances = compiled.scene.affordances;
  if (aliases && sceneAffordances) {
    // Generated joint names yield to physical sites. Move the carrier and
    // every rider together, retaining the original joint for pose lookup.
    const moved = new Map<string, string>();
    let taken: Set<string> | undefined;
    for (const place of sceneAffordances) {
      if (place.kind === undefined || !Object.hasOwn(aliases, place.id)) continue;
      taken ??= new Set([...sceneAffordances.map(({ id }) => id), ...Object.keys(aliases)]);
      let suffix = 1;
      while (taken.has(`${place.id}#${suffix}`)) ++suffix;
      const name = `${place.id}#${suffix}`;
      taken.add(name);
      moved.set(place.id, name);
    }
    if (moved.size) {
      const ids = { ...sceneJointIds };
      for (const [id, name] of moved) {
        setOwnProperty(ids, name, Object.hasOwn(ids, id) ? ids[id] : id);
        delete ids[id];
      }
      sceneJointIds = ids;
      sceneAffordances = sceneAffordances.map((place) => {
        const id = moved.get(place.id);
        const rides = place.rides === undefined ? undefined : moved.get(place.rides);
        return id === undefined && rides === undefined ? place :
          { ...place, id: id ?? place.id, ...(rides !== undefined && { rides }) };
      });
    }
    sceneAffordances = remapAffordances(sceneAffordances, aliases);
  }
  const modelAffordances = remapAffordances(compiled.model.affordances, aliases);
  if (
    ports === compiled.ports &&
    sites === compiled.sites &&
    controls === compiled.controls &&
    sceneAffordances === compiled.scene.affordances &&
    modelAffordances === compiled.model.affordances
  )
    return compiled;
  return {
    ...compiled,
    ...(sceneJointIds && { sceneJointIds }),
    ports,
    sites,
    controls,
    ...(sceneAffordances !== compiled.scene.affordances
      ? { scene: { ...compiled.scene, affordances: sceneAffordances } }
      : {}),
    ...(modelAffordances !== compiled.model.affordances
      ? { model: { ...compiled.model, affordances: modelAffordances } }
      : {}),
  };
}

/** Stop at the requested row. Later lookups share the first occurrence of each id. */
function indexAffordances(source: readonly IAutoMovieModelPlace[]) {
  const rows = new Map<string, number>();
  let cursor = 0;
  return (id: string): number | undefined => {
    const known = rows.get(id);
    if (known !== undefined) return known;
    while (cursor < source.length) {
      const row = cursor++;
      const name = source[row]!.id;
      if (!rows.has(name)) rows.set(name, row);
      if (name === id) return row;
    }
    return undefined;
  };
}

function remapAffordances<Item extends IAutoMovieModelPlace>(
  source: Item[],
  map: Readonly<Record<string, string>> | undefined,
): Item[] {
  if (map === undefined) return source;
  let next: Item[] | undefined;
  let index: ReturnType<typeof indexAffordances> | undefined;
  for (const [role, target] of Object.entries(map)) {
    if (role === target) continue;
    index ??= indexAffordances(source);
    const row = index(target);
    if (row === undefined) continue;
    next ??= [...source];
    const existingIndex = index(role);
    const aliased: Item = { ...source[row]!, id: role };
    if (existingIndex !== undefined) next[existingIndex] = aliased;
    else next.push(aliased);
  }
  return next ?? source;
}

function compiledSurfaceKind(
  surface: IAutoMovieGeometryPartCompiled["sites"][string]["surface"] | undefined,
): "point" | "line" | "patch" | undefined {
  if (surface === undefined) return undefined;
  switch (surface.type) {
    case "point":
      return "point";
    case "line":
    case "span":
      return "line";
    case "round":
      return surface.thickness !== undefined ? "line" : "patch";
    case "patch":
    case "rectangle":
    case "facing":
      return "patch";
  }
}

function remapRecord<Value>(
  source: Readonly<Record<string, Value>>,
  map: Readonly<Record<string, string>> | undefined,
): Readonly<Record<string, Value>> {
  if (map === undefined) return source;
  let changed: Record<string, Value> | undefined;
  for (const [role, target] of Object.entries(map)) {
    if (role === target || !Object.hasOwn(source, target)) continue;
    changed ??= { ...source };
    setOwnProperty(changed, role, source[target]!);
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

function formatMetres(n: number): string {
  return String(n);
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
