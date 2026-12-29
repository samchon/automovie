import {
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

import type { ISlotCheckOutcome } from "./ISlotCheckOutcome";
import type { createSlotExtentCache } from "./createSlotExtentCache";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

const SIZE_EPSILON: number = 1e-9;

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
  measureExtent: ReturnType<typeof createSlotExtentCache>,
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
        const affordance =
          compiled.scene.affordances?.find((a) => a.id === targetName) ??
          compiled.model.affordances.find((a) => a.id === targetName);
        const actualSurface =
          affordance?.surface?.type ?? compiledSurfaceKind(site.surface);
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

function remapCompiledNames(
  compiled: IAutoMovieGeometryPartCompiled,
  names: IAutoMoviePartSlot.INames,
): IAutoMovieGeometryPartCompiled {
  const ports = remapRecord(compiled.ports, names.ports);
  const sites = remapRecord(compiled.sites, names.sites);
  const controls = remapRecord(compiled.controls, names.controls);
  const sceneAffordances = compiled.scene.affordances
    ? remapAffordances(compiled.scene.affordances, names.sites)
    : compiled.scene.affordances;
  const modelAffordances = remapAffordances(compiled.model.affordances, names.sites);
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

function remapAffordances<Item extends IAutoMovieModelPlace>(
  source: Item[],
  map: Readonly<Record<string, string>> | undefined,
): Item[] {
  if (map === undefined) return source;
  let next: Item[] | undefined;
  for (const [role, target] of Object.entries(map)) {
    if (role === target) continue;
    const found: Item | undefined = source.find((item) => item.id === target);
    if (found === undefined) continue;
    next ??= [...source];
    const existingIndex: number = next.findIndex((item) => item.id === role);
    const aliased: Item = { ...found, id: role };
    if (existingIndex >= 0) next[existingIndex] = aliased;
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
