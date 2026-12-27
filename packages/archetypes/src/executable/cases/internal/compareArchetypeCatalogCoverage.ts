import type { IArchetypeBaselineManifest } from "./IArchetypeBaselineManifest";
import type { IArchetypeCall } from "./IArchetypeCall";
import type { IArchetypeCatalogCoverageReport } from "./IArchetypeCatalogCoverageReport";
import type { IArchetypeCatalogFinding } from "./IArchetypeCatalogFinding";
import type { IArchetypeMigrationDestination } from "./IArchetypeMigrationDestination";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";
import type { IArchetypePublishedGraph } from "./IArchetypePublishedGraph";

/**
 * Compares, in both directions, what the package publishes with the inventory
 * and the inventory with its destinations.
 *
 * A call of the baseline needs its entry even after its source is gone, and a
 * call added since needs one before the old catalog is dropped.
 */
export function compareArchetypeCatalogCoverage(props: {
  graph: Pick<IArchetypePublishedGraph, "entries">;
  baseline: IArchetypeBaselineManifest;
  inventory: readonly IArchetypeMigrationEntry[];
  destinations: readonly IArchetypeMigrationDestination[];
}): IArchetypeCatalogCoverageReport {
  const findings: IArchetypeCatalogFinding[] = [];
  const report = (
    kind: IArchetypeCatalogFinding["kind"],
    subject: string,
    detail: string | null = null,
  ): void => {
    findings.push({ kind, subject, detail });
  };

  const baseline: Map<string, IArchetypeBaselineManifest.ICall> = new Map(
    props.baseline.calls.map((call) => [keyOf(call), call]),
  );
  const live: Map<string, IArchetypePublishedGraph["entries"][number]> = new Map(
    props.graph.entries.map((call) => [keyOf(call), call]),
  );
  const recorded: Map<string, IArchetypeMigrationEntry> = new Map();
  for (const entry of props.inventory) {
    const key: string = keyOf(entry);
    if (recorded.has(key)) report("duplicate-entry", key);
    recorded.set(key, entry);
    if (entry.module.startsWith("models/garment/"))
      report("excluded-entry", key);
    else if (!baseline.has(key) && !live.has(key)) report("unknown-entry", key);
  }

  for (const key of new Set([...baseline.keys(), ...live.keys()])) {
    const entry: IArchetypeMigrationEntry | undefined = recorded.get(key);
    if (entry === undefined) {
      report("omitted-export", key);
      continue;
    }
    for (const variant of new Set([
      ...(baseline.get(key)?.variants ?? []),
      ...(live.get(key)?.variants ?? []),
    ]))
      if (!entry.variants.includes(variant))
        report("omitted-variant", key, variant);
    for (const id of live.get(key)?.affordances ?? [])
      if (!entry.contactNames.includes(id) && !entry.controlNames.includes(id))
        report("omitted-affordance", key, id);
  }

  // Two calls of one builder are one body, however different their names are.
  const builders: Map<string, string[]> = new Map();
  for (const [key, { sharedBuilder }] of live)
    if (sharedBuilder !== null)
      builders.set(sharedBuilder, [...(builders.get(sharedBuilder) ?? []), key]);
  for (const [builder, keys] of builders)
    if (keys.length > 1)
      for (const key of keys) {
        const entry: IArchetypeMigrationEntry | undefined = recorded.get(key);
        if (entry !== undefined && entry.sharedBuilder !== builder)
          report("unshared-builder", key, builder);
      }

  const planned: Map<string, IArchetypeMigrationDestination> = new Map();
  for (const destination of props.destinations) {
    if (planned.has(destination.target))
      report("duplicate-destination", destination.target);
    planned.set(destination.target, destination);
  }
  const claims: Map<string, IArchetypeMigrationEntry[]> = new Map();
  for (const entry of props.inventory)
    if (entry.target !== null)
      claims.set(entry.target, [...(claims.get(entry.target) ?? []), entry]);
  for (const [target, entries] of claims) {
    const destination: IArchetypeMigrationDestination | undefined =
      planned.get(target);
    if (destination === undefined) {
      report("missing-destination", target);
      continue;
    }
    const variants: Set<string> = new Set(entries.flatMap((x) => x.variants));
    const uses: Set<string> = new Set(
      entries.flatMap((x) => Object.keys(x.uses)),
    );
    for (const each of variants)
      if (!destination.variants.includes(each))
        report("missing-variant", target, each);
    for (const each of destination.variants)
      if (!variants.has(each)) report("unclaimed-variant", target, each);
    for (const each of uses)
      if (!destination.uses.includes(each)) report("missing-use", target, each);
    for (const each of destination.uses)
      if (!uses.has(each)) report("unclaimed-use", target, each);
  }
  for (const target of planned.keys())
    if (!claims.has(target)) report("unclaimed-destination", target);

  return {
    added: [...live.keys()].filter((key) => !baseline.has(key)).sort(order),
    removed: [...baseline.keys()].filter((key) => !live.has(key)).sort(order),
    findings: findings.sort(
      (a, b) =>
        order(a.kind, b.kind) ||
        order(a.subject, b.subject) ||
        order(a.detail ?? "", b.detail ?? ""),
    ),
  };
}

function keyOf(call: IArchetypeCall): string {
  return `${call.module}#${call.exportName}${call.method === null ? "" : `.${call.method}`}`;
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
