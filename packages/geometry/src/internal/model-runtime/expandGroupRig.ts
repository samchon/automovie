import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";

type Rig = IAutoMoviePartAssembly.IRig;
type Body = Pick<IAutoMoviePartAssembly.IGroupBody, "symmetries"> & { readonly rig?: Rig };
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/** Include named pairs after all the symmetry maps to which they refer are known. */
export function expandGroupRig(
  base: Rig | undefined,
  bodies: readonly Body[],
  producer: string,
  tell: (finding: Finding) => void,
): Rig | undefined {
  if (!bodies.some((body) => body.rig || body.symmetries)) return base;
  const channels = [...(base?.channels ?? [])];
  let root = base?.root;
  const ends = [...(base?.ends ?? [])];
  const sites = [...(base?.sites ?? [])];
  const restPairs = [...(base?.restPairs ?? [])];
  const carriers = [...(base?.carriers ?? [])];
  const couplings = [...(base?.couplings ?? [])];
  const symmetries = [...(base?.symmetries ?? [])];
  for (const { rig } of bodies) {
    if (rig?.root !== undefined) {
      if (root === undefined) root = rig.root;
      else tell(familyFinding(producer, "duplicate", ["rig", "root"], rig.root,
        "The rig already has a root.", "State the rig root once."));
    }
    if (rig?.ends) for (const end of rig.ends) ends.push(end);
    if (rig?.sites) for (const site of rig.sites) sites.push(site);
    if (rig?.restPairs) for (const pair of rig.restPairs) restPairs.push(pair);
    if (rig?.carriers) for (const carrier of rig.carriers) carriers.push(carrier);
    if (rig?.channels) for (const channel of rig.channels) channels.push(channel);
    if (rig?.couplings) for (const coupling of rig.couplings) couplings.push(coupling);
    if (rig?.symmetries) for (const map of rig.symmetries) symmetries.push(map);
  }
  const byId = new Map(symmetries.map((entry, index) => [entry.id, index]));
  const additions = new Map<string, {
    parts: IAutoMoviePartAssembly.ISymmetry["parts"][number][];
    values: IAutoMoviePartAssembly.ISymmetry["values"][number][];
  }>();
  for (const body of bodies) {
    if (!body.symmetries) continue;
    for (const [id, entry] of Object.entries(body.symmetries)) {
      if (!additions.has(id)) additions.set(id, { parts: [], values: [] });
      const extra = additions.get(id)!;
      if (entry.parts) for (const pair of entry.parts) extra.parts.push(pair);
      if (entry.values) for (const value of entry.values) extra.values.push(value);
    }
  }
  for (const [id, { parts, values }] of additions) {
    const index = byId.get(id);
    if (index === undefined) {
      tell(familyFinding(producer, "reference", ["groups", "symmetries", id], id,
        "No symmetry with this id.", "Name a declared symmetry."));
      continue;
    }
    const entry = symmetries[index]!;
    symmetries[index] = {
      ...entry,
      parts: [...entry.parts, ...parts],
      values: [...entry.values, ...values],
    };
  }
  return {
    ...base,
    ...(root !== undefined && { root }),
    ...(ends.length && { ends }),
    ...(sites.length && { sites }),
    ...(restPairs.length && { restPairs }),
    ...(carriers.length && { carriers }),
    ...(channels.length && { channels }),
    ...(couplings.length && { couplings }),
    ...(symmetries.length && { symmetries }),
  };
}
