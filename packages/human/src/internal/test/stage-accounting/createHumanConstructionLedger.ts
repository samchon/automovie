import type { IHumanConstructionBoundary } from "./IHumanConstructionBoundary";
import type { IHumanConstructionCounts } from "./IHumanConstructionCounts";

/**
 * Record entry, completion, query misses, cache/archive hits and single-charge
 * stage counts across detached and registered Human construction paths.
 *
 * Retains `lastBoundary()` even when an intermediate stage throws or times out.
 */
export function createHumanConstructionLedger(
  path: "detached" | "registered",
  scenario: IHumanConstructionCounts["scenario"],
): {
  readonly enter: (
    stage: string,
    source: IHumanConstructionBoundary["source"],
    queryName?: string,
  ) => void;
  readonly complete: (stage: string, detail?: string) => void;
  readonly interrupt: (reason: string) => IHumanConstructionBoundary | null;
  readonly observeCompiler: (
    event: { readonly type: string; readonly name?: string },
    onComplete?: (close: () => void) => void,
  ) => void;
  readonly chargeExclusive: (
    intervalName: string,
    units: number,
  ) => void;
  readonly addCount: (
    field: Exclude<
      keyof IHumanConstructionCounts,
      "path" | "scenario" | "contourReplays"
    >,
    delta?: number,
  ) => void;
  readonly recordReplay: (
    reason: keyof IHumanConstructionCounts["contourReplays"],
  ) => void;
  readonly recordContour: (contour?: {
    readonly clearRunsFound: number;
    readonly clearRunsSpliced: number;
    readonly cellsSkipped: number;
    readonly restarts: readonly (
      | "splice-failed"
      | "missing-mirror-twin"
      | "nonmanifold-splice"
      | "turned-faces-after-splice"
    )[];
  }) => void;
  readonly lastBoundary: () => IHumanConstructionBoundary | null;
  readonly boundaries: () => readonly IHumanConstructionBoundary[];
  readonly exclusiveCharges: () => ReadonlyMap<string, number>;
  readonly snapshot: () => IHumanConstructionCounts;
  readonly calls: (type: "service" | "execute" | "reuse", name: string) => number;
} {
  const entries: IHumanConstructionBoundary[] = [];
  const activeStack: IHumanConstructionBoundary[] = [];
  const charges: Map<string, number> = new Map();
  const events = { service: new Map<string, number>(), execute: new Map<string, number>(), reuse: new Map<string, number>() };
  let seq: number = 0;
  let last: IHumanConstructionBoundary | null = null;

  const counts = {
    path,
    scenario,
    sketchFits: 0,
    surfaces: 0,
    registrations: 0,
    oralLinings: 0,
    finalNormals: 0,
    armSketches: 0,
    headLayouts: 0,
    solidPreparations: 0,
    survivingNeighbors: 0,
    samples: 0,
    contourCellsBypassed: 0,
    contourClearRunsFound: 0,
    contourClearRunsSpliced: 0,
    contourReplays: {
      spliceFailed: 0,
      missingMirrorTwin: 0,
      nonmanifoldSplice: 0,
      turnedFacesAfterSplice: 0,
    },
    skinBodyMeshes: 0,
    oralPieces: 0,
    sealingPasses: 0,
    trimPasses: 0,
    bindPasses: 0,
    contactPasses: 0,
    chartSplits: 0,
    appearancePasses: 0,
    modelAssemblies: 0,
    modelForms: 0,
    drawSkins: 0,
    hostBuilds: 0,
    cacheHits: 0,
    archiveHits: 0,
    gcEvents: 0,
    peakMemoryBytes: 0,
  };

  function enter(
    stage: string,
    source: IHumanConstructionBoundary["source"],
    queryName?: string,
  ): void {
    const boundary: IHumanConstructionBoundary = {
      sequence: ++seq,
      stage,
      source,
      status: "entered",
      ...(queryName !== undefined ? { queryName } : {}),
    };
    entries.push(boundary);
    activeStack.push(boundary);
    last = boundary;
    if (source === "host") ++counts.hostBuilds;
    else if (source === "archive") ++counts.archiveHits;
    else ++counts.cacheHits;
  }

  function complete(stage: string, detail?: string): void {
    const open = activeStack.length > 0 ? activeStack[activeStack.length - 1] : undefined;
    if (!open || open.stage !== stage)
      throw new Error(`Cannot finish ${stage} while ${open?.stage ?? "no stage"} is active.`);
    activeStack.pop();
    const boundary: IHumanConstructionBoundary = {
      sequence: ++seq,
      stage,
      source: open?.source ?? "host",
      status: "completed",
      ...(open?.queryName !== undefined ? { queryName: open.queryName } : {}),
      ...(detail !== undefined ? { detail } : {}),
    };
    entries.push(boundary);
    last = boundary;
  }

  function interrupt(reason: string): IHumanConstructionBoundary | null {
    const open = activeStack.length > 0 ? activeStack[activeStack.length - 1] : last;
    if (open === null || open === undefined) return null;
    const boundary: IHumanConstructionBoundary = {
      sequence: ++seq,
      stage: open.stage,
      source: open.source,
      status: "interrupted",
      ...(open.queryName !== undefined ? { queryName: open.queryName } : {}),
      detail: reason,
    };
    entries.push(boundary);
    last = boundary;
    return boundary;
  }

  function observeCompiler(
    event: { readonly type: string; readonly name?: string },
    onComplete?: (close: () => void) => void,
  ): void {
    const name: string = event.name ?? "";
    if (event.type !== "execute" && event.type !== "service" && event.type !== "reuse") return;
    const observed = events[event.type];
    observed.set(name, (observed.get(name) ?? 0) + 1);
    if (event.type === "execute" || event.type === "service") {
      enter(name, "host", name);
      if (name === "human.armSketches") ++counts.armSketches;
      else if (name === "human.headLayout") ++counts.headLayouts;
      else if (name === "human.sketchSkin") ++counts.sketchFits;
      else if (name === "human.buildSurface") ++counts.surfaces;
      else if (name === "human.oralLining") ++counts.oralLinings;
      else if (name === "human.mouthPieces") ++counts.oralPieces;
      else if (name === "human.sealLips") ++counts.sealingPasses;
      else if (name === "human.registerSurface") ++counts.registrations;
      else if (name === "human.trimSkin") ++counts.trimPasses;
      else if (name === "human.skinNormals") ++counts.finalNormals;
      else if (name === "human.boundSkin") ++counts.bindPasses;
      else if (name === "human.skinBodyMesh") ++counts.skinBodyMeshes;
      else if (name === "human.drawSkin") ++counts.drawSkins;
      else if (name === "human.wearerContact") ++counts.contactPasses;
      else if (name === "human.appearance" || name === "human.texturedSkin")
        ++counts.appearancePasses;
      else if (name === "model.assembly") ++counts.modelAssemblies;
      else if (name === "model.form") ++counts.modelForms;
      if (onComplete) onComplete(() => complete(name));
      else complete(name);
    } else if (event.type === "reuse") {
      enter(name, "cache", name);
      complete(name, "reused");
    }
  }

  function chargeExclusive(intervalName: string, units: number): void {
    // Reject double-charging the exact same named interval key.
    if (charges.has(intervalName)) {
      throw new Error(`Interval "${intervalName}" was already charged once.`);
    }
    charges.set(intervalName, units);
  }

  return {
    enter,
    complete,
    interrupt,
    observeCompiler,
    calls: (type, name) => events[type].get(name) ?? 0,
    chargeExclusive,
    addCount(field, delta = 1): void {
      counts[field] += delta;
    },
    recordReplay(reason): void {
      ++counts.contourReplays[reason];
    },
    recordContour(contour): void {
      if (contour === undefined) return;
      counts.contourClearRunsFound += contour.clearRunsFound;
      counts.contourClearRunsSpliced += contour.clearRunsSpliced;
      counts.contourCellsBypassed += contour.cellsSkipped;
      for (let i: number = 0; i < contour.restarts.length; ++i) {
        const reason = contour.restarts[i]!;
        if (reason === "splice-failed") ++counts.contourReplays.spliceFailed;
        else if (reason === "missing-mirror-twin")
          ++counts.contourReplays.missingMirrorTwin;
        else if (reason === "nonmanifold-splice")
          ++counts.contourReplays.nonmanifoldSplice;
        else if (reason === "turned-faces-after-splice")
          ++counts.contourReplays.turnedFacesAfterSplice;
      }
    },
    lastBoundary: (): IHumanConstructionBoundary | null => last,
    boundaries: (): readonly IHumanConstructionBoundary[] => [...entries],
    exclusiveCharges: (): ReadonlyMap<string, number> => new Map(charges),
    snapshot: (): IHumanConstructionCounts => ({
      ...counts,
      contourReplays: { ...counts.contourReplays },
    }),
  };
}
