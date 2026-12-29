import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { IMountedPart } from "./IMountedPart";

/** One declaration per filling. A row has one join and its own public names per copy. */
export function mountParts(
  base: string,
  body: IAutoMoviePart | IAutoMoviePartUse,
  slots: Readonly<Record<string, IMountedPart | undefined>>,
  exports: Pick<IAutoMoviePartAssembly, "ports" | "sites" | "controls" | "bands" | "totalKg" | "rig">,
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = { [base]: "part" in body ? body : A.use(body) };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls = { ...exports.controls };
  const ports = { ...exports.ports };
  const sites = { ...exports.sites };
  const bands = { ...exports.bands };
  for (const [name, slot] of Object.entries(slots)) {
    if (slot === undefined) continue;
    const { at, part, demand, joint, publish } = slot;
    const source = "part" in part ? part : A.use(part);
    const use = { ...source, slot: { ...source.slot, demand } };
    const mount = (from: IAutoMoviePartRef, key?: string): void => {
      const suffix = key === undefined ? "" : "-" + key;
      const to = A.ref(name, demand.mount, key);
      const id = (slot.joinName ?? name) + suffix;
      joins[id] = joint === undefined ? A.fixed(from, to) : { ...joint, from, to };
      if (joint !== undefined) controls[id] = { joint: id };
      const maps = { controls, ports, sites, bands };
      for (const field of ["controls", "ports", "sites", "bands"] as const)
        for (const [out, own] of Object.entries(publish?.[field] ?? {}))
          maps[field][out + suffix] = A.ref(name, own, key);
    };
    if ("use" in at) {
      uses[name] = use;
      mount(at);
    } else {
      const rows = Object.entries(at.copies);
      uses[name] = A.repeat(use, rows.map(([key]) => ({ key })));
      for (const [key, from] of rows) mount(from, key);
    }
  }
  return A.assemble({ ...exports, base, uses, joins, ports, sites, controls, bands });
}
