import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { IMountedPart } from "./IMountedPart";

type Slots = Readonly<Record<string, IMountedPart | undefined>>;
type Additions = Partial<Pick<IAutoMoviePartAssembly, "uses" | "joins" | "controls" | "sites">> & {
  readonly slots?: Slots;
};

/** One declaration per filling. A row has one join and its own public names per copy. */
export function mountParts(
  base: string,
  body: IAutoMoviePart | IAutoMoviePartUse,
  slots: Slots,
  exports: Pick<IAutoMoviePartAssembly, "ports" | "sites" | "controls" | "bands" | "totalKg" | "rig">,
  additions: readonly Additions[] = [],
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = { [base]: "part" in body ? body : A.use(body) };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls = { ...exports.controls };
  const ports = { ...exports.ports };
  const sites = { ...exports.sites };
  const bands = { ...exports.bands };
  const maps = { uses, joins, controls, ports, sites, bands };
  const variants: IAutoMoviePartAssembly.IVariant[] = [];

  // Keep both declarations for the binder. An unconditional clause participates
  // in the same conflict check as an active author choice.
  function add<Field extends keyof typeof maps>(
    field: Field,
    name: string,
    value: (typeof maps)[Field][string],
  ): void {
    const map = maps[field];
    if (Object.hasOwn(map, name))
      variants.push({ when: [], [field]: { [name]: value } });
    else
      Object.defineProperty(map, name, { value, enumerable: true, writable: true, configurable: true });
  }

  function fill(name: string, slot: IMountedPart): void {
    const { at, part, demand, joint, publish } = slot;
    const source = "part" in part ? part : A.use(part);
    const prior = source.slot?.demand;
    // The receiver names the mount. Retain any additional requirements on the filling.
    const use: IAutoMoviePartUse = {
      ...source,
      slot: {
        ...source.slot,
        demand: prior === undefined ? demand : {
          ...prior,
          ...demand,
          ...(prior.ports && { ports: { ...prior.ports, ...demand.ports } }),
          ...(prior.controls && { controls: { ...prior.controls, ...demand.controls } }),
          ...(prior.sites && { sites: { ...prior.sites, ...demand.sites } }),
          ...(prior.maxSize && { maxSize: { ...prior.maxSize, ...demand.maxSize } }),
        },
      },
    };
    const mount = (from: IAutoMoviePartRef, key?: string): void => {
      const suffix = key === undefined ? "" : "-" + key;
      const to = A.ref(name, slot.joinPort ?? demand.mount, key);
      const id = (slot.joinName ?? name) + suffix;
      if (joint === undefined) add("joins", id, A.fixed(from, to));
      else {
        const { type, range, ...options } = joint;
        if (type === "hinge") add("joins", id, A.hinge(from, to, range, options));
        else if (range !== "endless") add("joins", id, A.slide(from, to, range, options));
        // Preserve an inadmissible slide verbatim for the compiler's range finding.
        else add("joins", id, { ...joint, from, to });
        add("controls", id, { joint: id });
      }
      for (const field of ["controls", "ports", "sites", "bands"] as const)
        for (const [out, own] of Object.entries(publish?.[field] ?? {}))
          add(field, out + suffix, A.ref(name, own, key));
    };
    if ("use" in at) {
      add("uses", name, use);
      mount(at);
    } else {
      const rows = Object.entries(at.copies);
      add("uses", name, A.repeat(use, rows.map(([key]) => ({ key }))));
      for (const [key, from] of rows) mount(from, key);
    }
  }
  const groups: readonly Additions[] = [{ slots }, ...additions];
  for (const group of groups) {
    for (const [name, slot] of Object.entries(group.slots ?? {}))
      if (slot !== undefined) fill(name, slot);
    for (const field of ["uses", "joins", "controls", "sites"] as const)
      for (const [name, value] of Object.entries(group[field] ?? {}))
        add(field, name, value);
  }
  return A.assemble({ ...exports, base, ...maps, ...(variants.length ? { variants } : {}) });
}
