import type { IArchetypeMigrationFixture } from "../IArchetypeMigrationFixture";
import type { IArchetypeBaselineManifest } from "./IArchetypeBaselineManifest";
import type { IArchetypeCall } from "./IArchetypeCall";
import type { IArchetypeCatalogCoverageReport } from "./IArchetypeCatalogCoverageReport";
import type { IArchetypeCatalogFinding } from "./IArchetypeCatalogFinding";
import type { IArchetypeMigrationDestination } from "./IArchetypeMigrationDestination";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";
import type { IArchetypePublishedGraph } from "./IArchetypePublishedGraph";
import { groupFor } from "./groupFor";

/**
 * Compares, in both directions, what the package publishes with the inventory
 * and the inventory with its destinations.
 *
 * A call of the baseline needs its entry even after its source is gone, and a
 * call added since needs one before the old catalog is dropped. Live external
 * readers are checked against both inventory and destinations. Retiring calls
 * (already absent or listed in `props.retiring` for preflight checks) must have
 * every baseline contact, control, per-variant obligation, and variant
 * preserved by kept calls, role-separated fixtures, or witnessed equivalents.
 *
 * @param props.fixtures Executed calls with the names that each one published.
 * @param props.retiring Optional call keys excluded from the live graph to
 *   preflight parity before deleting those symbols.
 */
export function compareArchetypeCatalogCoverage(props: {
  graph: Pick<IArchetypePublishedGraph, "entries">;
  baseline: IArchetypeBaselineManifest;
  inventory: readonly IArchetypeMigrationEntry[];
  destinations: readonly IArchetypeMigrationDestination[];
  fixtures: readonly (Pick<
    IArchetypeMigrationFixture,
    "module" | "exportName" | "method" | "target" | "expectedAffordances"
  > &
    Partial<
      Pick<
        IArchetypeMigrationFixture,
        "variant" | "expectedContacts" | "expectedControls"
      >
    >)[];
  retiring?: readonly string[];
}): IArchetypeCatalogCoverageReport {
  const findings: IArchetypeCatalogFinding[] = [];
  const report = (
    kind: IArchetypeCatalogFinding["kind"],
    subject: string,
    detail: string | null = null,
  ): void => {
    findings.push({ kind, subject, detail });
  };

  const retiring: ReadonlySet<string> = new Set(props.retiring ?? []);
  // Preflight removes a producer only from the set of possible replacements.
  // Its actual published API and readers still need inventory coverage.
  const original = new Map(props.graph.entries.map((call) => [keyOf(call), call]));
  const activeEntries = props.graph.entries.filter(
    (call) => !retiring.has(keyOf(call)),
  );
  const baseline: Map<string, IArchetypeBaselineManifest.ICall> = new Map(
    props.baseline.calls.map((call) => [keyOf(call), call]),
  );
  const live: Map<string, IArchetypePublishedGraph["entries"][number]> = new Map(
    activeEntries.map((call) => [keyOf(call), call]),
  );
  // An export recorded without a call stays published when it gains one.
  const published: Set<string> = new Set([
    ...live.keys(),
    ...activeEntries.map((call) => keyOf({ ...call, method: null })),
  ]);
  const recorded: Map<string, IArchetypeMigrationEntry> = new Map();
  const recordedByCall: Map<string, IArchetypeMigrationEntry> = new Map();
  const baselineByCall: Map<string, IArchetypeBaselineManifest.ICall> = new Map(
    props.baseline.calls.map((call) => [callKey(call), call]),
  );
  const originalByCall: Map<string, IArchetypePublishedGraph["entries"][number]> = new Map(
    props.graph.entries.map((call) => [callKey(call), call]),
  );
  const liveByCall: Map<string, IArchetypePublishedGraph["entries"][number]> = new Map(
    activeEntries.map((call) => [callKey(call), call]),
  );
  const publishedByCall: Set<string> = new Set([
    ...liveByCall.keys(),
    ...activeEntries.map((call) => callKey({ ...call, method: null })),
  ]);
  const originalOf = (key: string) =>
    original.get(key) ?? originalByCall.get(callKeyFromInventoryKey(key));
  const liveOf = (key: string) =>
    live.get(key) ?? liveByCall.get(callKeyFromInventoryKey(key));
  const baselineHas = (key: string) =>
    baseline.has(key) || baselineByCall.has(callKeyFromInventoryKey(key));
  const publishedHas = (key: string) =>
    published.has(key) || publishedByCall.has(callKeyFromInventoryKey(key));
  for (const entry of props.inventory) {
    const key: string = keyOf(entry);
    if (recorded.has(key)) report("duplicate-entry", key);
    recorded.set(key, entry);
    recordedByCall.set(callKey(entry), entry);
    if (
      entry.module.startsWith("models/garment/") ||
      entry.module.startsWith("primitives/garment/") ||
      entry.module.startsWith("templates/garments/")
    )
      report("excluded-entry", key);
    else if (
      !baselineHas(key) &&
      !original.has(key) &&
      entry.package !== "environments"
    )
      report("unknown-entry", key);
  }

  for (const key of new Set([...baseline.keys(), ...original.keys()])) {
    const entry: IArchetypeMigrationEntry | undefined =
      recorded.get(key) ?? recordedByCall.get(callKeyFromInventoryKey(key));
    if (entry === undefined) {
      report("omitted-export", key);
      continue;
    }
    for (const variant of new Set([
      ...(baseline.get(key)?.variants ?? baselineByCall.get(callKeyFromInventoryKey(key))?.variants ?? []),
      ...(originalOf(key)?.variants ?? []),
    ]))
      if (!entry.variants.includes(variant))
        report("omitted-variant", key, variant);
    for (const input of originalOf(key)?.parameters ?? [])
      if (!entry.parameters.includes(input)) report("omitted-input", key, input);
    for (const id of originalOf(key)?.affordances ?? [])
      if (!entry.contactNames.includes(id) && !entry.controlNames.includes(id))
        report("omitted-affordance", key, id);
    if (entry.target === null) {
      for (const user of Object.keys(originalOf(key)?.uses ?? {}))
        if (!(user in entry.uses)) report("omitted-use", key, user);
    }
  }

  // Two calls of one builder are one body, however different their names are.
  const builders: Map<string, string[]> = new Map();
  for (const [key, { sharedBuilder }] of original)
    if (sharedBuilder !== null)
      groupFor(builders, sharedBuilder).push(key);
  for (const [builder, keys] of builders)
    if (keys.length > 1)
      for (const key of keys) {
        const entry: IArchetypeMigrationEntry | undefined =
          recorded.get(key) ?? recordedByCall.get(callKeyFromInventoryKey(key));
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
      groupFor(claims, entry.target).push(entry);
  for (const [target, entries] of claims) {
    const destination: IArchetypeMigrationDestination | undefined =
      planned.get(target);
    if (destination === undefined) {
      report("missing-destination", target);
      continue;
    }
    const variants: Set<string> = new Set(entries.flatMap((x) => x.variants));
    const recordedUses: Set<string> = new Set(
      entries.flatMap((x) => Object.keys(x.uses)),
    );
    const liveUses: Set<string> = new Set(
      entries.flatMap((x) => Object.keys(originalOf(keyOf(x))?.uses ?? {})),
    );
    const allUses: Set<string> = new Set([...recordedUses, ...liveUses]);
    for (const each of liveUses)
      if (!recordedUses.has(each)) report("omitted-use", target, each);
    // A destination may already serve this package through another method.
    // That does not record the reader of this particular public call.
    for (const entry of entries) {
      const key = keyOf(entry);
      for (const [owner, paths] of Object.entries(originalOf(key)?.uses ?? {})) {
        if (!recordedUses.has(owner)) continue;
        for (const path of paths)
          if (!entry.uses[owner]?.includes(path)) report("omitted-use", key, path);
      }
    }
    for (const each of variants)
      if (!destination.variants.includes(each))
        report("missing-variant", target, each);
    for (const each of destination.variants)
      if (!variants.has(each)) report("unclaimed-variant", target, each);
    for (const each of allUses)
      if (!destination.uses.includes(each)) report("missing-use", target, each);
    for (const each of destination.uses)
      if (!allUses.has(each)) report("unclaimed-use", target, each);
  }
  for (const target of planned.keys())
    if (!claims.has(target)) report("unclaimed-destination", target);

  let fixtures: Map<string, (typeof props.fixtures)[number][]> | undefined;
  for (const [target, entries] of claims) {
    const removed: IArchetypeMigrationEntry[] = entries.filter(
      // Config checks the other root and its catalog exercises the moved variants.
      (entry) => entry.package !== "environments" && baselineHas(keyOf(entry)) && !publishedHas(keyOf(entry)),
    );
    const destination: IArchetypeMigrationDestination | undefined =
      planned.get(target);
    if (removed.length === 0 && destination?.variantObligations === undefined)
      continue;
    const keptEntries: {
      readonly entry: IArchetypeMigrationEntry;
      readonly call: IArchetypePublishedGraph["entries"][number];
    }[] = entries.flatMap((entry) => {
      const call = liveOf(keyOf(entry));
      return call === undefined ? [] : [{ entry, call }];
    });
    if (fixtures === undefined) {
      fixtures = new Map();
      for (const fixture of props.fixtures)
        groupFor(fixtures, fixture.target).push(fixture);
    }

    const keptContacts: Set<string> = new Set();
    const keptControls: Set<string> = new Set();
    const keptByVariant: Map<
      string,
      { readonly contacts: Set<string>; readonly controls: Set<string> }
    > = new Map();
    const variantBucket = (
      variant: string,
    ): { readonly contacts: Set<string>; readonly controls: Set<string> } => {
      let bucket = keptByVariant.get(variant);
      if (bucket === undefined) {
        bucket = { contacts: new Set(), controls: new Set() };
        keptByVariant.set(variant, bucket);
      }
      return bucket;
    };

    for (const { entry, call } of keptEntries) {
      const liveIds: ReadonlySet<string> = new Set(call.affordances);
      for (const id of entry.contactNames)
        if (liveIds.has(id)) keptContacts.add(id);
      for (const id of entry.controlNames)
        if (liveIds.has(id)) keptControls.add(id);
    }

    for (const fixture of fixtures.get(target) ?? []) {
      const key = keyOf(fixture);
      const call = liveOf(key);
      if (call === undefined || (recorded.get(key) ?? recordedByCall.get(callKeyFromInventoryKey(key)))?.target !== target) continue;
      // A name alone proves neither role. Baseline calls may still serve the
      // name but cannot prove their replacement implements a given variant.
      const names = new Set(fixture.expectedAffordances);
      const bucket =
        fixture.variant !== undefined && !baselineHas(key) &&
        call.variants.includes(fixture.variant)
          ? variantBucket(fixture.variant)
          : null;
      for (const id of fixture.expectedContacts ?? []) {
        if (!names.has(id)) continue;
        keptContacts.add(id);
        bucket?.contacts.add(id);
      }
      for (const id of fixture.expectedControls ?? []) {
        if (!names.has(id)) continue;
        keptControls.add(id);
        bucket?.controls.add(id);
      }
    }

    const lostAffordances: Set<string> = new Set();
    for (const id of new Set(removed.flatMap((x) => x.contactNames)))
      if (!keptContacts.has(id)) lostAffordances.add(id);
    for (const id of new Set(removed.flatMap((x) => x.controlNames)))
      if (!keptControls.has(id)) lostAffordances.add(id);
    for (const id of [...lostAffordances].sort(order))
      report("lost-affordance", target, id);

    // Per-variant obligations require a matching variant fixture with the exact role.
    for (const [variant, obligation] of Object.entries(
      destination?.variantObligations ?? {},
    )) {
      const bucket = keptByVariant.get(variant);
      for (const id of obligation.contacts ?? []) {
        if (!bucket?.contacts.has(id))
          report("lost-affordance", target, `${variant}:contact:${id}`);
      }
      for (const id of obligation.controls ?? []) {
        if (!bucket?.controls.has(id))
          report("lost-affordance", target, `${variant}:control:${id}`);
      }
    }

    const keptVariants: Set<string> = new Set(
      keptEntries.flatMap(({ call }) => call.variants),
    );
    const keptParameters: Set<string> = new Set(
      keptEntries.flatMap(({ call }) => call.parameters),
    );
    for (const each of new Set(removed.flatMap((x) => x.variants))) {
      if (each === "default" || keptVariants.has(each)) continue;
      const equivalent = destination?.variantEquivalents?.[each];
      const witnessed: boolean =
        equivalent !== undefined &&
        equivalent.replacement.trim().length > 0 &&
        equivalent.witness.trim().length > 0 &&
        (keptVariants.has(equivalent.replacement) ||
          keptParameters.has(equivalent.replacement));
      if (!witnessed) report("lost-variant", target, each);
    }
  }

  return {
    added: [...live.keys()].filter((key) => !baselineHas(key)).sort(order),
    removed: [...baseline.keys()]
      .filter((key) => !publishedHas(key))
      .sort(order),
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

function callKey(call: Pick<IArchetypeCall, "exportName" | "method">): string {
  return `${call.exportName}${call.method === null ? "" : `.${call.method}`}`;
}

function callKeyFromInventoryKey(key: string): string {
  const hash = key.indexOf("#");
  return hash === -1 ? key : key.slice(hash + 1);
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
