import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import type { Additions } from "./Additions";
import { mountJoint } from "./mountJoint";

type Slots = Readonly<Record<string, IAutoMovieArchetypeMounted | undefined>>;

/** One declaration per filling. A row has one join and its own public names per copy. */
export function mountParts(
  base: string,
  body: IAutoMoviePart | IAutoMoviePartUse,
  slots: Slots,
  exports: Pick<IAutoMoviePartAssembly, "ports" | "sites" | "controls" | "bands" | "totalKg" | "rig" | "draw" | "ground">,
  additions: readonly Additions[] = [],
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = { [base]: "part" in body ? body : AutoMovieArchetypePart.use(body) };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls = { ...exports.controls };
  const ports = { ...exports.ports };
  const sites = { ...exports.sites };
  const bands = { ...exports.bands };
  const maps = { uses, joins, controls, ports, sites, bands };
  const variants: IAutoMoviePartAssembly.IVariant[] = [];
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    ...(exports.rig?.couplings ?? []),
  ];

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

  function fill(name: string, slot: IAutoMovieArchetypeMounted): void {
    const { at, part, demand, joinPort, joinName, publish } = slot;
    const source = "part" in part ? part : AutoMovieArchetypePart.use(part);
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
      const to = AutoMovieArchetypePart.ref(name, joinPort ?? demand.mount, key);
      const id = (joinName ?? name) + suffix;
      const follows = slot.follows === undefined || slot.follows.leader === id
        ? undefined
        : slot.follows;
      const joint = slot.joint === undefined ? undefined : mountJoint({
        id,
        from,
        to,
        joint: slot.joint,
        follows,
        locks: slot.locks,
      });
      if (joint === undefined) add("joins", id, AutoMovieArchetypePart.fixed(from, to));
      else if (joint.when === undefined) {
        add("joins", id, joint.joint);
        add("controls", id, joint.control);
        if (joint.coupling !== undefined) couplings.push(joint.coupling);
      } else {
        variants.push({
          when: [joint.when.moving],
          joins: { [id]: joint.joint },
          controls: { [id]: joint.control },
          ...(joint.coupling === undefined ? {} : { rig: { couplings: [joint.coupling] } }),
        });
        variants.push({
          when: [joint.when.fixed],
          joins: { [id]: joint.fixed! },
        });
      }
      for (const field of ["controls", "ports", "sites", "bands"] as const)
        for (const [out, own] of Object.entries(publish?.[field] ?? {}))
          add(field, out + suffix, AutoMovieArchetypePart.ref(name, own, key));
    };
    if ("use" in at) {
      add("uses", name, use);
      mount(at);
    } else {
      const rows = Object.entries(at.copies);
      add("uses", name, AutoMovieArchetypePart.repeat(use, rows.map(([key]) => ({ key }))));
      for (const [key, from] of rows) mount(from, key);
    }
  }
  const groups: readonly Additions[] = [{ slots }, ...additions];
  for (const group of groups) {
    for (const [name, slot] of Object.entries(group.slots ?? {}))
      if (slot !== undefined) fill(name, slot);
    for (const field of ["uses", "joins", "controls", "ports", "sites", "bands"] as const)
      for (const [name, value] of Object.entries(group[field] ?? {}))
        add(field, name, value);
  }
  const rig = couplings.length === 0
    ? exports.rig
    : { ...exports.rig, couplings };
  return AutoMovieArchetypePart.assemble({
    ...exports,
    ...(rig === undefined ? {} : { rig }),
    base,
    ...maps,
    ...(variants.length ? { variants } : {}),
  });
}
