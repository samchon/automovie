import type {
  AutoMovieModelUnit,
  IAutoMoviePartPort,
  IAutoMoviePartSlot,
  IAutoMoviePartSurface,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { restExtent } from "../model-runtime/restExtent";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { evaluatePartExpression } from "./evaluatePartExpression";
import { slotSpans } from "./slotSpans";

/**
 * Validate a child assembly subtree against a declared `IAutoMoviePartSlot`
 * capability and size demand, applying exact `slot.names` aliasing on the
 * child's exported ports, sites and controls without reading geometry unless
 * `demand.maxSize` states at least one axis bound.
 */
export function checkAssemblySlot<
  TPort extends { readonly frame: IAutoMovieTransform; readonly accepts: IAutoMoviePartPort["accepts"] },
  TSite extends { readonly surface: IAutoMoviePartSurface["surface"] },
  TControl extends { readonly unit: string },
>(
  subtree: {
    readonly ports: Map<string, TPort>;
    readonly sites: Map<string, TSite>;
    readonly controls: Map<string, TControl>;
    readonly measureParts: () => readonly {
      readonly geometry: Parameters<typeof restExtent>[0][number]["geometry"];
      readonly transform: IAutoMovieTransform;
    }[];
  },
  slot: IAutoMoviePartSlot,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  at: readonly (string | number)[],
  issues: ModelIssues,
  filling?: {
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
  },
): void {
  let cachedExtent: ReturnType<typeof restExtent> | null | undefined;
  const mount = slot.demand?.mount;
  const receiver = mount === undefined ? undefined : subtree.ports.get(
    slot.names?.ports && Object.hasOwn(slot.names.ports, mount) ? slot.names.ports[mount]! : mount,
  );
  for (const [index, prior] of slot.prior?.entries() ?? [])
    check(prior.demand, prior.names, [...at, "slot", "prior", index, "demand"]);
  const { demand, names } = slot;
  if (demand) check(demand, names, [...at, "slot", "demand"]);

  function check(
    demand: IAutoMoviePartSlot.IDemand,
    names: IAutoMoviePartSlot["names"],
    path: readonly (string | number)[],
  ): void {
    // 1. Mount port check.
    if (demand.mount !== undefined) {
      const targetName: string =
        names?.ports && Object.hasOwn(names.ports, demand.mount)
          ? names.ports[demand.mount]!
          : demand.mount;
      const found = subtree.ports.get(targetName);
      if (found === undefined) {
        const available: readonly string[] = [...subtree.ports.keys()];
        issues.tell(
          "model.assembly",
          "reference",
          [...path, "mount"],
          `Slot mount "${demand.mount}" requires port "${targetName}", which is not published by this filling. Published ports: ${listNames(available)}.`,
          targetName,
        );
      }
    }

    // 2. Demanded ports check.
    if (demand.ports !== undefined) {
      const available: readonly string[] = [...subtree.ports.keys()];
      for (const [role, req] of Object.entries(demand.ports)) {
        const targetName: string =
          names?.ports && Object.hasOwn(names.ports, role)
            ? names.ports[role]!
            : role;
        const port = subtree.ports.get(targetName);
        if (port === undefined) {
          if (role === demand.mount) continue;
          issues.tell(
            "model.assembly",
            "reference",
            [...path, "ports", role],
            `Slot port "${role}" requires port "${targetName}", which is not published by this filling. Published ports: ${listNames(available)}.`,
            targetName,
          );
          continue;
        }
        if (req.accepts !== undefined && !portAcceptsMatches(port.accepts, req.accepts)) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...path, "ports", role, "accepts"],
            `Slot port "${role}" (mapped to "${targetName}") requires accepts "${req.accepts}", but filling port accepts "${port.accepts}".`,
            port.accepts,
          );
        }
      }
    }

    // 3. Demanded sites check.
    if (demand.sites !== undefined) {
      const available: readonly string[] = [...subtree.sites.keys()];
      for (const [role, req] of Object.entries(demand.sites)) {
        const targetName: string =
          names?.sites && Object.hasOwn(names.sites, role)
            ? names.sites[role]!
            : role;
        const site = subtree.sites.get(targetName);
        if (site === undefined) {
          issues.tell(
            "model.assembly",
            "reference",
            [...path, "sites", role],
            `Slot site "${role}" requires site "${targetName}", which is not published by this filling. Published sites: ${listNames(available)}.`,
            targetName,
          );
          continue;
        }
        const actualSurface = compiledSurfaceKind(site.surface);
        if (req.surface !== undefined && actualSurface !== req.surface) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...path, "sites", role, "surface"],
            `Slot site "${role}" (mapped to "${targetName}") requires surface "${req.surface}", but filling site has "${actualSurface ?? "none"}".`,
            actualSurface ?? null,
          );
        }
      }
    }

    // 4. Demanded controls check.
    if (demand.controls !== undefined) {
      const available: readonly string[] = [...subtree.controls.keys()];
      for (const [role, req] of Object.entries(demand.controls)) {
        const targetName: string =
          names?.controls && Object.hasOwn(names.controls, role)
            ? names.controls[role]!
            : role;
        const control = subtree.controls.get(targetName);
        if (control === undefined) {
          issues.tell(
            "model.assembly",
            "reference",
            [...path, "controls", role],
            `Slot control "${role}" requires control "${targetName}", which is not published by this filling. Published controls: ${listNames(available)}.`,
            targetName,
          );
          continue;
        }
        if (req.unit !== undefined && !sameSlotUnit(control.unit, req.unit)) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...path, "controls", role, "unit"],
            `Slot control "${role}" (mapped to "${targetName}") requires unit "${req.unit}", but filling control has unit "${control.unit}".`,
            control.unit,
          );
        }
      }
    }

    // 5. Demanded maxSize check (reads geometry ONLY when at least one axis bound is stated).
    const maxSize = demand.maxSize;
    if (maxSize !== undefined) {
      const axes: (readonly ["x" | "y" | "z", number])[] = [];
      for (const axis of ["x", "y", "z"] as const) {
        const raw = maxSize[axis];
        if (raw === undefined) continue;
        const bound: number | undefined =
          typeof raw === "number"
            ? raw
            : issues.attempt("model.bind", [...path, "maxSize", axis], () => {
                // The receiver owns a named bound. Only an absent name can
                // come from the filling, including a locally declared root.
                return evaluatePartExpression(raw, values, units, "m", undefined, filling);
              });
        if (bound !== undefined) axes.push([axis, bound]);
      }
      if (axes.length > 0) {
        if (cachedExtent === undefined) {
          const parts = subtree.measureParts();
          const rot: IAutoMovieQuaternion | null = receiver
            ? inverse(receiver.frame.rotation)
            : null;
          const oriented =
            rot !== null
              ? parts.map((p) => ({
                  geometry: p.geometry,
                  transform: {
                    translation: rotateVector(rot, p.transform.translation),
                    rotation: multiply(rot, p.transform.rotation),
                    scale: p.transform.scale,
                  },
                }))
              : parts;
          cachedExtent = oriented.length ? restExtent(oriented) : null;
        }
        const extent = cachedExtent;
        if (extent !== null) {
          const spans: ReturnType<typeof slotSpans> = slotSpans(extent);
          // The spans lose digits with the distance of the parts from the slot, not with their size.
          const rounding: number = weldDistance(
            Math.max(
              Math.abs(extent.min.x), Math.abs(extent.min.y), Math.abs(extent.min.z),
              Math.abs(extent.max.x), Math.abs(extent.max.y), Math.abs(extent.max.z),
            ),
          );
          for (const [axis, bound] of axes) {
            const measured: number = spans[axis];
            if (measured > bound + rounding) {
              issues.tell(
                "model.assembly",
                "range",
                [...path, "maxSize", axis],
                `Filling extent along slot ${axis.toUpperCase()} is ${formatMetres(measured)} m, exceeding slot bound ${formatMetres(bound)} m.`,
                measured,
              );
            }
          }
        }
      }
    }
  }

  // Apply explicit `slot.names` aliasing onto child maps so enclosing assembly references
  // resolve by the slot's declared role names.
  if (names?.ports) aliasMap(subtree.ports, names.ports);
  // A failed explicit mapping cannot bind the slot to a different port
  // just because that port happens to bear the role's name.
  if (demand?.mount !== undefined && !receiver) subtree.ports.delete(demand.mount);
  if (names?.sites) aliasMap(subtree.sites, names.sites);
  if (names?.controls) aliasMap(subtree.controls, names.controls);
}

function aliasMap<T>(
  target: Map<string, T>,
  map: Readonly<Record<string, string>>,
): void {
  const snapshot = new Map(target);
  for (const [role, source] of Object.entries(map)) {
    const entry = snapshot.get(source);
    if (entry !== undefined) target.set(role, entry);
  }
}

function compiledSurfaceKind(
  surface: IAutoMoviePartSurface["surface"] | undefined,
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
