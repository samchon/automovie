import {
  AutoMovieCoreLoftFrameSource,
  AutoMovieCoreLoftPoint,
  AutoMovieCoreLoftSectionSource,
  AutoMovieCoreLoftViewSource,
  AutoMovieCoreViewLoft,
} from "@automovie/core";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftResolver } from "../../conic/conic-loft/humanConicLoftResolver";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import type { IHumanConstructionClusterCache } from "../../construction-cache/IHumanConstructionClusterCache";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import type { IHumanSplineRingSampler } from "../../conic/conic-loft/IHumanSplineRingSampler";
import { prepareHumanSplineRingSampler } from "../../conic/conic-loft/prepareHumanSplineRingSampler";
import { sampleHumanConicRing } from "../../conic/conic-loft/sampleHumanConicRing";
import { sliceHumanDomedStations } from "../../conic/conic-loft/sliceHumanDomedStations";
import type { placeHumanAssembly } from "../placement/placeHumanAssembly";
import type { IHumanConstructionLeaves } from "./IHumanConstructionLeaves";

/**
 * Prepare the shared station probes and paired lofts for one construction.
 * A reflected family has the same sagitta as its source, except where the
 * sides request different crease windows. Keep each resolver with its owner.
 */
export function prepareHumanConstructionLeaves(
  placed: ReturnType<typeof placeHumanAssembly>,
  sampling: IHumanBodyConstructionParams["sampling"],
  layer: number,
  phaseTimer: IHumanConstructionPhaseTimer,
  profile: IHumanConstructionProfile | undefined,
  overriddenPhaseFaces: ReadonlySet<string> | undefined,
  clusterCache: IHumanConstructionClusterCache | undefined,
): IHumanConstructionLeaves {
  const cacheCounters: IHumanConstructionProfile["clusterCache"] =
    clusterCache === undefined ? undefined : profile?.clusterCache;
  const activeTimer: IHumanConstructionPhaseTimer | undefined =
    profile === undefined ? undefined : phaseTimer;
  function measureIf<T>(name: string, fn: () => T): T {
    return activeTimer === undefined ? fn() : activeTimer.measure(name, fn);
  }
  let trunkLeafKey: string | undefined;
  const sources: Map<string, IAutoMovieViewPart> = new Map();
  const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map();
  // Exact bilateral twins created by `twin()` share the positive side's
  // z=0-reflected sagitta geometry; record origin names and positive folded
  // station results so mirrored families without asymmetric creases avoid
  // rebuilding throwaway probe lofts.
  const twinOrigins: Map<IAutoMovieHumanConicLoft.IFamily, string> =
    new Map();
  const foldedByPositiveFamily: Map<
    string,
    {
      readonly input: readonly number[];
      readonly output: readonly number[];
      readonly unchanged: boolean;
    }
  > = new Map();
  // One memoized section resolver per family object, call-scoped: a leaf's probe lofts and final part resolve each shared station once, and the cache dies with this construction. Resolution never reads reliefs, so the reliefs-stripped probe builds use the same resolver.
  const resolvers: Map<IAutoMovieHumanConicLoft.IFamily, IHumanConicLoftResolver> =
    new Map();
  function resolverFor(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IHumanConicLoftResolver {
    let resolver: IHumanConicLoftResolver | undefined = resolvers.get(family);
    if (resolver === undefined) {
      resolver = humanConicLoftResolver(family);
      resolvers.set(family, resolver);
    }
    return resolver;
  }
  const faceLayers: [number, number, number][] = sampling.trunkFaceLayers.map(
    ([start, end, step]): [number, number, number] => [
      placed.station(placed.body.trunk.name, start),
      placed.station(placed.body.trunk.name, end),
      placed.station(placed.body.trunk.name, start, step),
    ],
  );
  return {
    sources,
    lofts,
    resolvers,
    resolverFor,
    leaf,
    twin,
    get trunkLeafKey(): string | undefined {
      return trunkLeafKey;
    },
  };

  // Reflection preserves distance along the path. Creases belong to the
  // requested side, but only the original family owns a station map.
  function creaseWindowsFor(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): [number, number][] {
    const owner: string = twinOrigins.get(family) ?? family.name;
    const windows: [number, number][] = [];
    for (const crease of sampling.fold.creases)
      if (crease.family === family.name)
        windows.push([
          placed.station(owner, crease.stations[0]),
          placed.station(owner, crease.stations[1]),
        ]);
    return windows;
  }

  function leaf(
    family: IAutoMovieHumanConicLoft.IFamily,
    fine: number = -Infinity,
    close: number = sampling.webLayerMm,
    pitch: number = layer,
    until: number = Infinity,
    dome: number = Infinity,
  ): IAutoMovieConstructionNode {
    const leafStart: number =
      profile === undefined ? 0 : performance.now();
    const skippedTurnScan: boolean =
      family.turn !== undefined &&
      overriddenPhaseFaces?.has(family.name) === true;
    let leafCacheKey: string | undefined;
    let creaseWindows: [number, number][] | undefined;
    if (clusterCache !== undefined) {
      const reliefNetRows: number[] = (family.reliefs ?? []).map(
        (relief): number =>
          sampling.netLayerRows[
            relief.name.replace(/(\.twin)?(\.mirror)?$/, "")
          ] ?? relief.rows,
      );
      creaseWindows = creaseWindowsFor(family);
      leafCacheKey = clusterCache.keyOf([
        "leaf",
        family,
        fine,
        close,
        pitch,
        until,
        dome,
        layer,
        skippedTurnScan,
        sampling.fold.phases,
        sampling.fold.fine,
        sampling.fold.least,
        sampling.fold.sagitta,
        sampling.fold.turn,
        family.name === placed.body.trunk.name ? faceLayers : null,
        reliefNetRows,
        creaseWindows,
      ]);
      if (family.name === placed.body.trunk.name) trunkLeafKey = leafCacheKey;
      const cachedLeaf: IHumanConstructionClusterCache.ILeafEntry | undefined =
        clusterCache.getLeaf(leafCacheKey);
      if (cachedLeaf !== undefined) {
        if (cacheCounters !== undefined) cacheCounters.leafHits += 1;
        measureIf("leaf.cacheHit", (): void => {
          if (cachedLeaf.loft !== null)
            lofts.set(cachedLeaf.part, cachedLeaf.loft);
          sources.set(family.name, cachedLeaf.part);
        });
        if (profile !== undefined) {
          profile.families.push({
            family: family.name,
            milliseconds: performance.now() - leafStart,
            sweptMs: 0,
            domedMs: 0,
            foldedMs: 0,
            partMs: 0,
            stationsIn: cachedLeaf.stationsIn,
            stationsSwept: cachedLeaf.stationsSwept,
            stationsDomed: cachedLeaf.stationsDomed,
            stationsOut: cachedLeaf.stationsOut,
            loftsBuilt: 0,
            reusedProbePart: cachedLeaf.reusedProbePart,
            reusedProbeLoft: cachedLeaf.reusedProbeLoft,
            skippedTurnScan,
            reusedCluster: true,
          });
        }
        return { type: "source", name: family.name, source: family.name };
      }
      if (cacheCounters !== undefined) cacheCounters.leafMisses += 1;
    }
    const from: number = family.knots[0]!;
    const to: number = Math.min(family.knots.at(-1)!, until);
    const count: number = Math.ceil((to - from) / pitch) + 1;
    const even: number[] = Array.from(
      { length: count },
      (_: unknown, i: number): number =>
        i === count - 1 ? to : from + ((to - from) * i) / (count - 1),
    );

    // Inside a relief whose net is finer along the station than the layers, each layer interval is cut until it is as fine.
    const stations: number[] = even.flatMap(
      (s: number, i: number): number[] => {
        if (i === 0) return [s];
        const before: number = even[i - 1]!;
        const step: number = Math.min(
          pitch,
          before < fine ? close : pitch,
          ...(family.name === placed.body.trunk.name
            ? faceLayers
                .filter(([start, end]): boolean => s > start && before < end)
                .map(([, , step]): number => step)
            : []),
          ...(family.reliefs ?? [])
            .filter(
              (relief): boolean =>
                relief.stations.start < s && relief.stations.end > before,
            )
            .map(
              (relief): number =>
                (relief.stations.end - relief.stations.start) /
                ((sampling.netLayerRows[
                  relief.name.replace(/(\.twin)?(\.mirror)?$/, "")
                ] ?? relief.rows) -
                  3),
            ),
        );
        const cuts: number = Math.ceil((s - before) / step - 1e-9);
        return Array.from(
          { length: cuts },
          (_: unknown, k: number): number =>
            before + ((s - before) * (k + 1)) / cuts,
        );
      },
    );
    const resolver: IHumanConicLoftResolver = resolverFor(family);
    let leafLoftsBuilt: number = 0;
    const sweptStart: number =
      profile === undefined ? 0 : performance.now();
    const sweptResult: {
      readonly stations: number[];
      readonly chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null;
      readonly unchanged: boolean;
      readonly loftBuilt: boolean;
    } = phaseTimer.measure(
      "leaf.swept",
      (): {
        readonly stations: number[];
        readonly chain:
          | NonNullable<IAutoMovieViewLoft.IResult["chain"]>
          | null;
        readonly unchanged: boolean;
        readonly loftBuilt: boolean;
      } => swept(family, stations, resolver),
    );
    const sweptMs: number =
      profile === undefined ? 0 : performance.now() - sweptStart;
    if (sweptResult.loftBuilt) leafLoftsBuilt += 1;
    const partFamily: IAutoMovieHumanConicLoft.IFamily = skippedTurnScan
      ? { ...family, turn: undefined }
      : family;
    const reusedSweptForDome: NonNullable<
      IAutoMovieViewLoft.IResult["chain"]
    > | null = sweptResult.unchanged ? sweptResult.chain : null;
    const domedStart: number =
      profile === undefined ? 0 : performance.now();
    const domedResult: {
      readonly stations: number[];
      readonly loftBuilt: boolean;
    } = phaseTimer.measure(
      "leaf.domed",
      (): { readonly stations: number[]; readonly loftBuilt: boolean } =>
        domed(
          family,
          sweptResult.stations,
          dome,
          resolver,
          reusedSweptForDome,
        ),
    );
    const domedStations: number[] = domedResult.stations;
    const domedMs: number =
      profile === undefined ? 0 : performance.now() - domedStart;
    if (domedResult.loftBuilt) leafLoftsBuilt += 1;
    const foldedStart: number =
      profile === undefined ? 0 : performance.now();
    const foldedResult: {
      readonly stations: number[];
      readonly probePart: IAutoMovieViewPart | null;
      readonly probeLoft: IAutoMovieViewLoft.IResult | null;
      readonly unchanged: boolean;
      readonly loftBuilt: boolean;
    } = phaseTimer.measure(
      "leaf.folded",
      (): {
        readonly stations: number[];
        readonly probePart: IAutoMovieViewPart | null;
        readonly probeLoft: IAutoMovieViewLoft.IResult | null;
        readonly unchanged: boolean;
        readonly loftBuilt: boolean;
      } => folded(family, domedStations, resolver, creaseWindows),
    );
    const foldedMs: number =
      profile === undefined ? 0 : performance.now() - foldedStart;
    if (foldedResult.loftBuilt) leafLoftsBuilt += 1;
    const reusedProbePart: boolean =
      foldedResult.unchanged &&
      partFamily.turn === undefined &&
      foldedResult.probePart !== null;
    const reusedProbeLoft: boolean =
      reusedProbePart && foldedResult.probeLoft !== null;
    const partStart: number =
      profile === undefined ? 0 : performance.now();
    const builtPart: IAutoMovieViewPart = reusedProbePart
      ? foldedResult.probePart!
      : phaseTimer.measure(
          "leaf.partBuild",
          (): IAutoMovieViewPart =>
            AutoMovieHumanConicLoft.part(
              partFamily,
              foldedResult.stations,
              resolver,
            ),
        );
    const partMs: number =
      profile === undefined ? 0 : performance.now() - partStart;
    if (
      !reusedProbePart &&
      partFamily.turn !== undefined &&
      partFamily.native === undefined
    )
      leafLoftsBuilt += 1;
    if (reusedProbeLoft) lofts.set(builtPart, foldedResult.probeLoft!);
    sources.set(family.name, builtPart);
    if (clusterCache !== undefined && leafCacheKey !== undefined) {
      clusterCache.setLeaf(leafCacheKey, {
        part: builtPart,
        loft: reusedProbeLoft ? foldedResult.probeLoft! : null,
        stationsIn: stations.length,
        stationsSwept: sweptResult.stations.length,
        stationsDomed: domedStations.length,
        stationsOut: foldedResult.stations.length,
        reusedProbePart,
        reusedProbeLoft,
      });
    }
    if (profile !== undefined) {
      profile.viewLoftsBuilt += leafLoftsBuilt;
      profile.families.push({
        family: family.name,
        milliseconds: performance.now() - leafStart,
        sweptMs,
        domedMs,
        foldedMs,
        partMs,
        stationsIn: stations.length,
        stationsSwept: sweptResult.stations.length,
        stationsDomed: domedStations.length,
        stationsOut: foldedResult.stations.length,
        loftsBuilt: leafLoftsBuilt,
        reusedProbePart,
        reusedProbeLoft,
        skippedTurnScan,
        ...(clusterCache === undefined ? {} : { reusedCluster: false }),
      });
    }
    return { type: "source", name: family.name, source: family.name };
  }

  function sampleFlatRing(
    chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]>,
    station: number,
    phaseCount: number,
  ): Float64Array {
    const at: (phase: number) => number[] = humanCalibratedSection(
      AutoMovieCoreLoftPoint.sampler(chain, station),
    );
    const out: Float64Array = new Float64Array(3 * phaseCount);
    for (let j: number = 0; j < phaseCount; ++j) {
      const p: number[] = at((2 * Math.PI * j) / phaseCount);
      const off: number = 3 * j;
      out[off] = p[0]!;
      out[off + 1] = p[1]!;
      out[off + 2] = p[2]!;
    }
    return out;
  }

  function domed(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
    from: number,
    resolver: IHumanConicLoftResolver,
    reusedChain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null,
  ): { readonly stations: number[]; readonly loftBuilt: boolean } {
    if (from === Infinity) return { stations, loftBuilt: false };
    const phaseCount: number = sampling.fold.phases;
    const [bottom, top]: [
      IAutoMovieHumanConicLoft.ITip | null,
      IAutoMovieHumanConicLoft.ITip | null,
    ] = family.tips ?? [null, null];
    let activeChain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null =
      reusedChain;
    let loftBuilt: boolean = false;
    const directPath: IAutoMovieViewAxis.IAxis | null =
      family.native === undefined ? AutoMovieHumanConicLoft.axis(family) : null;
    const rings: (Float64Array | undefined)[] = new Array<
      Float64Array | undefined
    >(stations.length);
    function ensureChain(): NonNullable<
      IAutoMovieViewLoft.IResult["chain"]
    > | null {
      if (activeChain === null && !loftBuilt) {
        loftBuilt = true;
        // Slice unused lower wall stations only when the proven non-uniform
        // natural-cubic decay bound certifies <= 1e-18 boundary influence at
        // and above `from` in both linear and closing root coordinates; else
        // keep the full station list unchanged.
        const loftStations: number[] =
          family.native === undefined && bottom === null
            ? sliceHumanDomedStations(stations, from, top)
            : stations;
        const probePart: IAutoMovieViewPart = measureIf(
          "leaf.domed.partBuild",
          (): IAutoMovieViewPart =>
            AutoMovieHumanConicLoft.part(
              { ...family, reliefs: undefined, turn: undefined },
              loftStations,
              resolver,
            ),
        );
        activeChain = measureIf(
          "leaf.domed.loftCreate",
          (): IAutoMovieViewLoft.IResult =>
            AutoMovieCoreViewLoft.create(probePart),
        ).chain;
      }
      return activeChain;
    }
    function ringAt(index: number): Float64Array | null {
      let cached: Float64Array | undefined = rings[index];
      if (cached !== undefined) return cached;
      const station: number = stations[index]!;
      const inWall: boolean =
        (bottom === null || station >= bottom.from) &&
        (top === null || station <= top.from);
      if (directPath !== null && inWall) {
        const direct: Float64Array | null = measureIf(
          "leaf.domed.directRing",
          (): Float64Array | null =>
            sampleHumanConicRing(
              resolver.resolve(station).input,
              directPath.at(station),
              phaseCount,
            ),
        );
        if (direct !== null) {
          rings[index] = direct;
          return direct;
        }
      }
      const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null =
        ensureChain();
      if (chain === null) return null;
      cached = measureIf(
        "leaf.domed.loftSample",
        (): Float64Array => sampleFlatRing(chain, station, phaseCount),
      );
      rings[index] = cached;
      return cached;
    }
    function moved(aIndex: number, bIndex: number): number | null {
      const low: Float64Array | null = ringAt(aIndex);
      const high: Float64Array | null = ringAt(bIndex);
      if (low === null || high === null) return null;
      let maxDist: number = -Infinity;
      for (let j: number = 0; j < phaseCount; ++j) {
        const off: number = 3 * j;
        const dist: number = Math.hypot(
          low[off]! - high[off]!,
          low[off + 1]! - high[off + 1]!,
          low[off + 2]! - high[off + 2]!,
        );
        if (dist > maxDist) maxDist = dist;
      }
      return maxDist;
    }
    const out: number[] = [];
    for (let i: number = 0; i < stations.length; ++i) {
      const s: number = stations[i]!;
      if (i === 0) {
        out.push(s);
        continue;
      }
      const before: number = stations[i - 1]!;
      let cuts: number = 1;
      if (before >= from) {
        const spanDist: number | null = moved(i - 1, i);
        if (spanDist === null) return { stations, loftBuilt };
        cuts = Math.max(1, Math.ceil(spanDist / layer - 1e-9));
      }
      for (let k: number = 0; k < cuts; ++k)
        out.push(before + ((s - before) * (k + 1)) / cuts);
    }
    return { stations: out, loftBuilt };
  }

  function sameFrameOrientation(
    a: IAutoMovieLoftSectionFrame,
    b: IAutoMovieLoftSectionFrame,
  ): boolean {
    return (
      a.u[0] === b.u[0] &&
      a.u[1] === b.u[1] &&
      a.u[2] === b.u[2] &&
      a.v[0] === b.v[0] &&
      a.v[1] === b.v[1] &&
      a.v[2] === b.v[2]
    );
  }

  function swept(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
    resolver: IHumanConicLoftResolver,
  ): {
    readonly stations: number[];
    readonly chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null;
    readonly unchanged: boolean;
    readonly loftBuilt: boolean;
  } {
    if (family.centres.length < 3)
      return { stations, chain: null, unchanged: true, loftBuilt: false };
    const path: IAutoMovieViewAxis.IAxis =
      AutoMovieHumanConicLoft.axis(family);
    const phaseCount: number = sampling.fold.phases;
    const frames: IAutoMovieLoftSectionFrame[] = stations.map(
      (s: number): IAutoMovieLoftSectionFrame => path.at(s),
    );
    // On any interval where adjacent frames share identical orientation
    // (fU === tU and fV === tV, including straight distal tip-dome spans),
    // every ring point translates uniformly by |tO - fO|, so reach() equals
    // Math.hypot(tO - fO) exactly without sampling any ring.
    const intervalRotated: Uint8Array = new Uint8Array(stations.length);
    const needsRing: Uint8Array = new Uint8Array(stations.length);
    let anyRotated: boolean = false;
    for (let i: number = 1; i < stations.length; ++i) {
      if (!sameFrameOrientation(frames[i - 1]!, frames[i]!)) {
        intervalRotated[i] = 1;
        needsRing[i - 1] = 1;
        needsRing[i] = 1;
        anyRotated = true;
      }
    }
    let rings: (Float64Array | undefined)[] | null = null;
    let chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null = null;
    let loftBuilt: boolean = false;
    if (anyRotated) {
      const [bottom, top]: [
        IAutoMovieHumanConicLoft.ITip | null,
        IAutoMovieHumanConicLoft.ITip | null,
      ] = family.tips ?? [null, null];
      let canSampleDirectly: boolean = family.native === undefined;
      if (canSampleDirectly) {
        for (let i: number = 0; i < stations.length; ++i) {
          if (needsRing[i] === 0) continue;
          const s: number = stations[i]!;
          if (
            (bottom !== null && s < bottom.from) ||
            (top !== null && s > top.from)
          ) {
            canSampleDirectly = false;
            break;
          }
        }
      }
      if (canSampleDirectly) {
        const directRings: (Float64Array | undefined)[] | null = measureIf(
          "leaf.swept.directRing",
          (): (Float64Array | undefined)[] | null => {
            const outRings: (Float64Array | undefined)[] = new Array<
              Float64Array | undefined
            >(stations.length);
            for (let i: number = 0; i < stations.length; ++i) {
              if (needsRing[i] === 0) continue;
              const ring: Float64Array | null = sampleHumanConicRing(
                resolver.resolve(stations[i]!).input,
                frames[i]!,
                phaseCount,
              );
              if (ring === null) return null;
              outRings[i] = ring;
            }
            return outRings;
          },
        );
        if (directRings !== null) rings = directRings;
      }
      if (rings === null) {
        loftBuilt = true;
        const probePart: IAutoMovieViewPart = measureIf(
          "leaf.swept.partBuild",
          (): IAutoMovieViewPart =>
            AutoMovieHumanConicLoft.part(
              { ...family, reliefs: undefined, turn: undefined },
              stations,
              resolver,
            ),
        );
        const loft: IAutoMovieViewLoft.IResult = measureIf(
          "leaf.swept.loftCreate",
          (): IAutoMovieViewLoft.IResult =>
            AutoMovieCoreViewLoft.create(probePart),
        );
        if (loft.chain === null)
          return { stations, chain: null, unchanged: true, loftBuilt: true };
        chain = loft.chain;
        const fallbackChain: NonNullable<
          IAutoMovieViewLoft.IResult["chain"]
        > = chain;
        rings = measureIf(
          "leaf.swept.loftSample",
          (): (Float64Array | undefined)[] => {
            const sweptSampler: IHumanSplineRingSampler =
              prepareHumanSplineRingSampler(fallbackChain, phaseCount);
            const outRings: (Float64Array | undefined)[] = new Array<
              Float64Array | undefined
            >(stations.length);
            for (let i: number = 0; i < stations.length; ++i) {
              if (needsRing[i] === 0) continue;
              outRings[i] = sweptSampler.sample(stations[i]!);
            }
            return outRings;
          },
        );
      }
    }
    const activeRings: (Float64Array | undefined)[] | null = rings;
    function reach(fromIndex: number, toIndex: number): number {
      const from: IAutoMovieLoftSectionFrame = frames[fromIndex]!;
      const to: IAutoMovieLoftSectionFrame = frames[toIndex]!;
      const ring: Float64Array = activeRings![fromIndex]!;
      const fOx: number = from.origin[0]!;
      const fOy: number = from.origin[1]!;
      const fOz: number = from.origin[2]!;
      const fUx: number = from.u[0]!;
      const fUy: number = from.u[1]!;
      const fUz: number = from.u[2]!;
      const fVx: number = from.v[0]!;
      const fVy: number = from.v[1]!;
      const fVz: number = from.v[2]!;
      const tOx: number = to.origin[0]!;
      const tOy: number = to.origin[1]!;
      const tOz: number = to.origin[2]!;
      const tUx: number = to.u[0]!;
      const tUy: number = to.u[1]!;
      const tUz: number = to.u[2]!;
      const tVx: number = to.v[0]!;
      const tVy: number = to.v[1]!;
      const tVz: number = to.v[2]!;
      let maxDist: number = -Infinity;
      for (let j: number = 0; j < phaseCount; ++j) {
        const off: number = 3 * j;
        const px: number = ring[off]!;
        const py: number = ring[off + 1]!;
        const pz: number = ring[off + 2]!;
        const rx: number = px - fOx;
        const ry: number = py - fOy;
        const rz: number = pz - fOz;
        const x: number = rx * fUx + ry * fUy + rz * fUz;
        const y: number = rx * fVx + ry * fVy + rz * fVz;
        const dist: number = Math.hypot(
          tOx + x * tUx + y * tVx - px,
          tOy + x * tUy + y * tVy - py,
          tOz + x * tUz + y * tVz - pz,
        );
        if (dist > maxDist) maxDist = dist;
      }
      return maxDist;
    }
    const out: number[] = [];
    let unchanged: boolean = true;
    for (let i: number = 0; i < stations.length; ++i) {
      const s: number = stations[i]!;
      if (i === 0) {
        out.push(s);
        continue;
      }
      const before: number = stations[i - 1]!;
      let spanDist: number;
      if (intervalRotated[i] === 0) {
        const from: IAutoMovieLoftSectionFrame = frames[i - 1]!;
        const to: IAutoMovieLoftSectionFrame = frames[i]!;
        spanDist = Math.hypot(
          to.origin[0]! - from.origin[0]!,
          to.origin[1]! - from.origin[1]!,
          to.origin[2]! - from.origin[2]!,
        );
      } else {
        spanDist = Math.max(reach(i - 1, i), reach(i, i - 1));
      }
      const cuts: number = Math.max(1, Math.ceil(spanDist / layer - 1e-9));
      if (cuts > 1) unchanged = false;
      for (let k: number = 0; k < cuts; ++k)
        out.push(before + ((s - before) * (k + 1)) / cuts);
    }
    return {
      stations: unchanged ? stations : out,
      chain,
      unchanged,
      loftBuilt,
    };
  }

  function sameStationList(
    a: readonly number[],
    b: readonly number[],
  ): boolean {
    if (a.length !== b.length) return false;
    for (let i: number = 0; i < a.length; ++i) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function folded(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
    resolver: IHumanConicLoftResolver,
    cachedWindows: [number, number][] | undefined,
  ): {
    readonly stations: number[];
    readonly probePart: IAutoMovieViewPart | null;
    readonly probeLoft: IAutoMovieViewLoft.IResult | null;
    readonly unchanged: boolean;
    readonly loftBuilt: boolean;
  } {
    if ((family.reliefs ?? []).length === 0)
      return {
        stations,
        probePart: null,
        probeLoft: null,
        unchanged: true,
        loftBuilt: false,
      };
    const fold: IHumanBodyConstructionParams["sampling"]["fold"] =
      sampling.fold;
    const minSplitSpan: number = 2 * fold.least;
    let hasSplittableSpan: boolean = false;
    for (let i: number = 1; i < stations.length; ++i) {
      if (stations[i]! - stations[i - 1]! > minSplitSpan) {
        hasSplittableSpan = true;
        break;
      }
    }
    if (!hasSplittableSpan)
      return {
        stations,
        probePart: null,
        probeLoft: null,
        unchanged: true,
        loftBuilt: false,
      };
    const windows: [number, number][] = cachedWindows ?? creaseWindowsFor(family);
    const originFamilyName: string | undefined = twinOrigins.get(family);
    if (windows.length === 0 && originFamilyName !== undefined) {
      const mirroredCache:
        | {
            readonly input: readonly number[];
            readonly output: readonly number[];
            readonly unchanged: boolean;
          }
        | undefined = foldedByPositiveFamily.get(originFamilyName);
      if (
        mirroredCache !== undefined &&
        sameStationList(mirroredCache.input, stations)
      ) {
        return {
          stations: [...mirroredCache.output],
          probePart: null,
          probeLoft: null,
          unchanged: mirroredCache.unchanged,
          loftBuilt: false,
        };
      }
    }
    const probePart: IAutoMovieViewPart = measureIf(
      "leaf.folded.partBuild",
      (): IAutoMovieViewPart =>
        AutoMovieHumanConicLoft.part(
          family.turn === undefined ? family : { ...family, turn: undefined },
          stations,
          resolver,
        ),
    );
    // When every probed station lies strictly inside the wall (outside caps),
    // retain the direct view-source chain directly instead of fitting full
    // spline layers + surface via AutoMovieCoreViewLoft.create (~230 ms saved).
    const [foldBottom, foldTop]: [
      IAutoMovieHumanConicLoft.ITip | null,
      IAutoMovieHumanConicLoft.ITip | null,
    ] = family.tips ?? [null, null];
    const allInWall: boolean =
      stations.length >= 2 &&
      (foldBottom === null || stations[0]! >= foldBottom.from) &&
      (foldTop === null || stations[stations.length - 1]! <= foldTop.from);
    const directProbe: IAutoMovieLoftViewSource.IResult | null = allInWall
      ? AutoMovieCoreLoftViewSource.create(probePart)
      : null;
    let chain: IAutoMovieLoftChain | null = null;
    let loft: IAutoMovieViewLoft.IResult | null = null;
    let directSource: IAutoMovieLoftViewSource.ISource | undefined;
    let loftBuilt: boolean = false;
    if (directProbe !== null && directProbe.success) {
      directSource = directProbe.value;
      const firstS: number = stations[0]!;
      const lastS: number = stations[stations.length - 1]!;
      const zeroCoef: number[] = new Array<number>(2 * probePart.order).fill(
        0,
      );
      let lightChain: IAutoMovieLoftChain = {
        name: probePart.name,
        basis: "spline",
        order: probePart.order,
        rule: "polar",
        samples: probePart.samples,
        layers: [
          {
            y: firstS,
            frame: probePart.axis.at(firstS),
            coefficients: zeroCoef,
            slopes: zeroCoef,
          },
          {
            y: lastS,
            frame: probePart.axis.at(lastS),
            coefficients: zeroCoef,
            slopes: zeroCoef,
          },
        ],
        ...(probePart.reliefs === undefined
          ? {}
          : { reliefs: probePart.reliefs }),
      };
      lightChain = AutoMovieCoreLoftFrameSource.retain(
        lightChain,
        probePart.axis,
      );
      lightChain = AutoMovieCoreLoftSectionSource.retain(
        lightChain,
        directSource,
      );
      chain = lightChain;
    } else {
      loftBuilt = true;
      loft = measureIf(
        "leaf.folded.loftCreate",
        (): IAutoMovieViewLoft.IResult =>
          AutoMovieCoreViewLoft.create(probePart),
      );
      chain = loft.chain;
    }
    if (chain === null)
      return {
        stations,
        probePart: null,
        probeLoft: null,
        unchanged: true,
        loftBuilt,
      };
    const coarseCount: number = fold.phases;
    const fineCount: number = fold.fine;
    // When fineCount is a power-of-two multiple of coarseCount (e.g., 192 =
    // 2 * 96), every stride-th fine phase equals the coarse phase bit-for-bit
    // in IEEE 754, so crease windows reuse already-sampled coarse rings.
    const fineStride: number =
      windows.length > 0 &&
      fineCount > coarseCount &&
      fineCount % coarseCount === 0
        ? fineCount / coarseCount
        : 0;
    const canReuseCoarseInFine: boolean =
      fineStride > 1 && (fineStride & (fineStride - 1)) === 0;
    const coarseInWindows: Map<number, Float64Array> | null =
      canReuseCoarseInFine ? new Map<number, Float64Array>() : null;
    function inAnyWindow(station: number): boolean {
      for (let w: number = 0; w < windows.length; ++w) {
        const win: [number, number] = windows[w]!;
        if (station >= win[0] && station <= win[1]) return true;
      }
      return false;
    }
    const coarseSampler: IHumanSplineRingSampler =
      prepareHumanSplineRingSampler(
        chain,
        coarseCount,
        directSource,
        directSource === undefined ? undefined : probePart.axis,
      );
    const fineSampler: IHumanSplineRingSampler | null =
      windows.length > 0
        ? prepareHumanSplineRingSampler(
            chain,
            fineCount,
            directSource,
            directSource === undefined ? undefined : probePart.axis,
          )
        : null;
    function sampleFineRing(station: number): Float64Array {
      const coarse: Float64Array | undefined =
        coarseInWindows?.get(station);
      return fineSampler!.sample(station, coarse, fineStride);
    }
    function between(
      a: number,
      low: Float64Array,
      b: number,
      high: Float64Array,
      out: number[],
    ): void {
      if (b - a <= minSplitSpan) return;
      const middle: number = (a + b) / 2;
      const mid: Float64Array = coarseSampler.sample(middle);
      if (coarseInWindows !== null && inAnyWindow(middle))
        coarseInWindows.set(middle, mid);
      let off: boolean = false;
      for (let j: number = 0; j < coarseCount; ++j) {
        const idx: number = 3 * j;
        if (
          Math.hypot(
            mid[idx]! - (low[idx]! + high[idx]!) / 2,
            mid[idx + 1]! - (low[idx + 1]! + high[idx + 1]!) / 2,
            mid[idx + 2]! - (low[idx + 2]! + high[idx + 2]!) / 2,
          ) > fold.sagitta
        ) {
          off = true;
          break;
        }
      }
      if (!off) return;
      between(a, low, middle, mid, out);
      out.push(middle);
      between(middle, mid, b, high, out);
    }
    const rings: (Float64Array | undefined)[] = new Array<
      Float64Array | undefined
    >(stations.length);
    function ringAt(index: number): Float64Array {
      let cached: Float64Array | undefined = rings[index];
      if (cached === undefined) {
        const s: number = stations[index]!;
        cached = coarseSampler.sample(s);
        rings[index] = cached;
        if (coarseInWindows !== null && inAnyWindow(s))
          coarseInWindows.set(s, cached);
      }
      return cached;
    }
    const cut: number[] = measureIf("leaf.folded.coarseSample", (): number[] => {
      const coarseStations: number[] = [];
      for (let i: number = 0; i < stations.length; ++i) {
        if (i > 0 && stations[i]! - stations[i - 1]! > minSplitSpan)
          between(
            stations[i - 1]!,
            ringAt(i - 1),
            stations[i]!,
            ringAt(i),
            coarseStations,
          );
        coarseStations.push(stations[i]!);
      }
      return coarseStations;
    });
    if (windows.length === 0) {
      const unchanged: boolean = cut.length === stations.length;
      if (originFamilyName === undefined) {
        foldedByPositiveFamily.set(family.name, {
          input: stations,
          output: cut,
          unchanged,
        });
      }
      return {
        stations: cut,
        probePart: unchanged ? probePart : null,
        probeLoft: unchanged ? loft : null,
        unchanged,
        loftBuilt,
      };
    }
    function turned(
      low: Float64Array,
      mid: Float64Array,
      high: Float64Array,
      idx: number,
    ): number {
      const ux: number = mid[idx]! - low[idx]!;
      const uy: number = mid[idx + 1]! - low[idx + 1]!;
      const uz: number = mid[idx + 2]! - low[idx + 2]!;
      const wx: number = high[idx]! - mid[idx]!;
      const wy: number = high[idx + 1]! - mid[idx + 1]!;
      const wz: number = high[idx + 2]! - mid[idx + 2]!;
      const cosine: number =
        (ux * wx + uy * wy + uz * wz) /
        (Math.hypot(ux, uy, uz) * Math.hypot(wx, wy, wz));
      return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
    }
    function bend(
      a: number,
      low: Float64Array,
      b: number,
      high: Float64Array,
      out: number[],
    ): void {
      if (b - a <= minSplitSpan) return;
      const middle: number = (a + b) / 2;
      const mid: Float64Array = sampleFineRing(middle);
      let off: boolean = false;
      for (let j: number = 0; j < fineCount; ++j) {
        if (turned(low, mid, high, 3 * j) > fold.turn) {
          off = true;
          break;
        }
      }
      if (!off) return;
      bend(a, low, middle, mid, out);
      out.push(middle);
      bend(middle, mid, b, high, out);
    }
    function inside(a: number, b: number): boolean {
      for (let w: number = 0; w < windows.length; ++w) {
        const win: [number, number] = windows[w]!;
        if (a >= win[0] && b <= win[1]) return true;
      }
      return false;
    }
    const sharp: (Float64Array | undefined)[] = new Array<
      Float64Array | undefined
    >(cut.length);
    function sharpAt(index: number): Float64Array {
      let cached: Float64Array | undefined = sharp[index];
      if (cached === undefined) {
        cached = sampleFineRing(cut[index]!);
        sharp[index] = cached;
      }
      return cached;
    }
    const out: number[] = measureIf("leaf.folded.fineSample", (): number[] => {
      const fineStations: number[] = [];
      for (let i: number = 0; i < cut.length; ++i) {
        const s: number = cut[i]!;
        if (i > 0 && s - cut[i - 1]! > minSplitSpan && inside(cut[i - 1]!, s))
          bend(cut[i - 1]!, sharpAt(i - 1), s, sharpAt(i), fineStations);
        fineStations.push(s);
      }
      return fineStations;
    });
    const unchanged: boolean = out.length === stations.length;
    return {
      stations: out,
      probePart: unchanged ? probePart : null,
      probeLoft: unchanged ? loft : null,
      unchanged,
      loftBuilt,
    };
  }
  function twin(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily {
    let twinCacheKey: string | undefined;
    if (clusterCache !== undefined) {
      twinCacheKey = clusterCache.keyOf([
        "twin",
        family,
        family.name + ".mirror",
      ]);
      const cachedTwin: IAutoMovieHumanConicLoft.IFamily | undefined =
        clusterCache.getTwin(twinCacheKey);
      if (cachedTwin !== undefined) {
        twinOrigins.set(cachedTwin, family.name);
        return cachedTwin;
      }
    }
    const mirrored: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanConicLoft.mirror(family, family.name + ".mirror");
    if (clusterCache !== undefined && twinCacheKey !== undefined)
      clusterCache.setTwin(twinCacheKey, mirrored);
    twinOrigins.set(mirrored, family.name);
    return mirrored;
  }
}
