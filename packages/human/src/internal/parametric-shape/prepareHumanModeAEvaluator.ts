import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanNativeScaleProfileOf } from "../shape-curves/native-scale-profile/humanNativeScaleProfileOf";
import type { IHumanModeACoverageEntry } from "./IHumanModeACoverageEntry";
import type { IHumanModeADiagnostics } from "./IHumanModeADiagnostics";
import type { IHumanModeAEvaluator } from "./IHumanModeAEvaluator";
import type { IHumanModeAMaster } from "./IHumanModeAMaster";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";
import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanShapeScatter } from "./IHumanShapeScatter";
import { recoverHumanModeAStationDomain } from "./recoverHumanModeAStationDomain";

/** One full turn in radians. */
const TURN: number = 2 * Math.PI;

/**
 * Prepare the Mode-A analytic material-coordinate evaluator over one fixed
 * master topology: bake each covered vertex's section coordinates once, then
 * re-evaluate rest positions in closed form per slider update.
 *
 * Mathematical basis (`Derived`, after the native source law):
 * - A vertex of a trunk or limb wall family sits in its owner face's section
 *   plane at its material station `s`. At the reference bake its position is
 *   `p0 = o0(s) + f_u u0(s) + f_v v0(s)`, with `(o0, u0, v0)` the section
 *   frame of the family's reference axis and `(f_u, f_v)` the section chart
 *   coordinates. Preparation recovers `(f_u, f_v)` and the out-of-plane
 *   remainder `f_w` by projecting `p0 - o0(s)` onto the frame axes, with `w`
 *   the unit section normal `u x v` (`f_w` is zero for exact loft samples and
 *   small for trimmed ones; carrying it is exact whenever the axis keeps its
 *   station speed and never worse than dropping it).
 * - The native source law scales the section chart directionally,
 *   `a(s) f_u` and `b(s) f_v` (`humanNativeSourceLawCreate` and its varying
 *   product-rule form; the phase remap `atan2(b sin t, a cos t)` is the same
 *   scaling in polar form). The person's family axis is read in material
 *   stations, so its length map applies inside `at(s)`. One update therefore
 *   evaluates `p1 = o1(s) + a(s) f_u u1(s) + b(s) f_v v1(s) + f_w w1(s)` in
 *   the person's section frame — exactly the realized wall geometry wherever
 *   no relief net or port band covers the vertex.
 * - Station domain resolution checks `spec.domain` first, then
 *   `master.stationDomains`, and falls back to geometric axis-projection
 *   recovery (`recoverHumanModeAStationDomain`) when `spec.searchDomain` is
 *   provided, eliminating trimmed-face drift on archives storing only `[0, 1]`
 *   normalized stations.
 * - Preparation deduplicates exact material stations per owner so each slider
 *   update evaluates `axis.at(s)` and `scale(s)` once per unique station into
 *   a reused flat frame table, keeping 40k–80k vertex evaluations far inside
 *   the 16.6 ms interactive budget with zero steady-state allocations.
 *
 * @param master The fixed master topology at the reference bake.
 * @param owners The served owners' bake-time specs, by owner surface name.
 * @returns The prepared evaluator.
 */
export function prepareHumanModeAEvaluator(
  master: IHumanModeAMaster,
  owners: ReadonlyMap<string, IHumanModeAOwnerSpec>,
): IHumanModeAEvaluator {
  if (master.positions.length % 3 !== 0)
    throw new Error("mode-a master positions must pack complete xyz triples");
  const vertexCount: number = master.positions.length / 3;
  if (master.coordinates.length !== 3 * vertexCount)
    throw new Error(
      "mode-a master coordinates must hold [owner, station, phase] per vertex",
    );

  // Copy master positions once into contiguous binary64 storage so evaluate()
  // never touches lazy-boxed array getters.
  const masterPositions: Float64Array = Float64Array.from(master.positions);

  // Pre-bucket vertices by master owner index in one O(V) pass only when at
  // least one owner needs geometric station-domain recovery.
  let needsDomainRecovery: boolean = false;
  for (const [name, spec] of owners) {
    if (
      spec.domain === undefined &&
      readMasterStationDomain(master.stationDomains, name) === undefined &&
      spec.searchDomain !== undefined
    ) {
      needsDomainRecovery = true;
      break;
    }
  }
  let ownerBuckets: number[][] | null = null;
  if (needsDomainRecovery) {
    ownerBuckets = Array.from(
      { length: master.owners.length },
      (): number[] => [],
    );
    for (let v: number = 0; v < vertexCount; ++v) {
      const oi: number = master.coordinates[3 * v]!;
      if (oi === Math.trunc(oi) && oi >= 0 && oi < master.owners.length)
        ownerBuckets[oi]!.push(v);
    }
  }

  // Admit the served owners and resolve each owner's observed station domain once.
  const names: string[] = [];
  const specs: IHumanModeAOwnerSpec[] = [];
  const resolvedDomains: IHumanModeAStationDomain[] = [];
  const slots: Map<string, number> = new Map();
  let recoveredDomainCount: number = 0;
  for (const [name, spec] of owners) {
    let domain: IHumanModeAStationDomain;
    if (spec.domain !== undefined) {
      domain = validateDomain(spec.domain, name);
    } else {
      const fromMaster: IHumanModeAStationDomain | undefined =
        readMasterStationDomain(master.stationDomains, name);
      if (fromMaster !== undefined) {
        domain = validateDomain(fromMaster, name);
      } else if (spec.searchDomain !== undefined) {
        recoveredDomainCount += 1;
        const ownerIdx: number = master.owners.indexOf(name);
        domain = validateDomain(
          recoverHumanModeAStationDomain(
            master,
            name,
            spec.reference,
            spec.searchDomain,
            ownerBuckets !== null && ownerIdx >= 0
              ? ownerBuckets[ownerIdx]
              : undefined,
          ),
          name,
        );
      } else {
        throw new Error(
          "mode-a owner requires domain, master.stationDomains entry, or searchDomain: " +
            name,
        );
      }
    }
    slots.set(name, specs.length);
    names.push(name);
    specs.push(spec);
    resolvedDomains.push(domain);
  }

  const slotCount: number = specs.length;
  const slotOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  const totals: Map<string, number> = new Map();
  const excludedTally: Map<string, number> = new Map();
  const coveredList: number[] = [];
  const coveredSlotList: number[] = [];
  const coveredDepthList: number[] = [];
  const coveredBreadthList: number[] = [];
  const coveredAxialList: number[] = [];
  const coveredStationLocalIndex: number[] = [];

  // Deduplicate exact material stations per owner once during preparation so
  // ring vertices share one axis.at(s) and scale(s) evaluation per frame.
  const uniqueStationMaps: Map<number, number>[] = Array.from(
    { length: slotCount },
    (): Map<number, number> => new Map(),
  );
  const uniqueStationLists: number[][] = Array.from(
    { length: slotCount },
    (): number[] => [],
  );
  const refFrameCaches: Map<number, IAutoMovieLoftSectionFrame>[] = Array.from(
    { length: slotCount },
    (): Map<number, IAutoMovieLoftSectionFrame> => new Map(),
  );

  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = master.coordinates[3 * v]!;
    if (oi !== Math.trunc(oi) || oi < 0 || oi >= master.owners.length)
      throw new Error(
        "mode-a master coordinate owner index out of range at vertex " + v,
      );
    const name: string = master.owners[oi]!;
    totals.set(name, (totals.get(name) ?? 0) + 1);
    const slot: number = slots.get(name) ?? -1;
    if (slot < 0) continue;
    const spec: IHumanModeAOwnerSpec = specs[slot]!;
    const domain: IHumanModeAStationDomain = resolvedDomains[slot]!;
    const normalized: number = master.coordinates[3 * v + 1]!;
    if (normalized < -STATION_EPSILON || normalized > 1 + STATION_EPSILON)
      throw new Error(
        "mode-a master normalized station outside [0, 1] at vertex " + v,
      );
    const station: number =
      domain.minimum + normalized * (domain.maximum - domain.minimum);
    const phase: number = master.coordinates[3 * v + 2]!;
    let excluded: boolean = false;
    for (const window of spec.exclusions ?? [])
      if (insideWindow(station, phase, window)) {
        excluded = true;
        break;
      }
    if (excluded) {
      excludedTally.set(name, (excludedTally.get(name) ?? 0) + 1);
      continue;
    }

    const stationMap: Map<number, number> = uniqueStationMaps[slot]!;
    let localStationIdx: number | undefined = stationMap.get(station);
    let frame: IAutoMovieLoftSectionFrame;
    if (localStationIdx === undefined) {
      const stationList: number[] = uniqueStationLists[slot]!;
      localStationIdx = stationList.length;
      stationList.push(station);
      stationMap.set(station, localStationIdx);
      frame = spec.reference.at(station);
      refFrameCaches[slot]!.set(localStationIdx, frame);
    } else {
      frame = refFrameCaches[slot]!.get(localStationIdx)!;
    }

    const vo: number = 3 * v;
    const dx: number = masterPositions[vo]! * 1000 - frame.origin[0];
    const dy: number = masterPositions[vo + 1]! * 1000 - frame.origin[1];
    const dz: number = masterPositions[vo + 2]! * 1000 - frame.origin[2];
    const [ux, uy, uz]: [number, number, number] = frame.u;
    const [vx, vy, vz]: [number, number, number] = frame.v;
    const wx: number = uy * vz - uz * vy;
    const wy: number = uz * vx - ux * vz;
    const wz: number = ux * vy - uy * vx;

    slotOf[v] = slot;
    coveredList.push(v);
    coveredSlotList.push(slot);
    coveredDepthList.push(dx * ux + dy * uy + dz * uz);
    coveredBreadthList.push(dx * vx + dy * vy + dz * vz);
    coveredAxialList.push(dx * wx + dy * wy + dz * wz);
    coveredStationLocalIndex.push(localStationIdx);
  }

  const coveredCount: number = coveredList.length;
  const vertices: Uint32Array = new Uint32Array(coveredList);
  const coveredSlotOf: Int32Array = new Int32Array(coveredSlotList);
  const coveredDepthsMm: Float64Array = Float64Array.from(coveredDepthList);
  const coveredBreadthsMm: Float64Array = Float64Array.from(coveredBreadthList);
  const coveredAxialsMm: Float64Array = Float64Array.from(coveredAxialList);

  // Pack unique stations across all owners into one flat frame table (12 floats
  // per unique station: ox, oy, oz, a*ux, a*uy, a*uz, b*vx, b*vy, b*vz, wx, wy, wz).
  const slotStationBase: Int32Array = new Int32Array(slotCount);
  const slotUniqueStations: Float64Array[] = new Array<Float64Array>(slotCount);
  let totalUniqueStations: number = 0;
  for (let slot: number = 0; slot < slotCount; ++slot) {
    slotStationBase[slot] = totalUniqueStations;
    const list: number[] = uniqueStationLists[slot]!;
    slotUniqueStations[slot] = Float64Array.from(list);
    totalUniqueStations += list.length;
  }
  const rowFrameOffset: Uint32Array = new Uint32Array(coveredCount);
  const slotVertexCounts: Uint32Array = new Uint32Array(slotCount);
  for (let i: number = 0; i < coveredCount; ++i) {
    const slot: number = coveredSlotOf[i]!;
    rowFrameOffset[i] =
      12 * (slotStationBase[slot]! + coveredStationLocalIndex[i]!);
    slotVertexCounts[slot] = slotVertexCounts[slot]! + 1;
  }

  // Group covered indices by owner slot so sparse updates iterate only active
  // (non-verbatim) owners and skip verbatim owners completely.
  const slotVertexStarts: Uint32Array = new Uint32Array(slotCount + 1);
  for (let slot: number = 0; slot < slotCount; ++slot)
    slotVertexStarts[slot +
      1] =
      slotVertexStarts[slot]! + slotVertexCounts[slot]!;
  const slotCoveredIndices: Uint32Array = new Uint32Array(coveredCount);
  const slotVertexCursor: Uint32Array = new Uint32Array(
    slotVertexStarts.subarray(0, slotCount),
  );
  for (let i: number = 0; i < coveredCount; ++i) {
    const slot: number = coveredSlotOf[i]!;
    const pos: number = slotVertexCursor[slot]!;
    slotVertexCursor[slot] = pos + 1;
    slotCoveredIndices[pos] = i;
  }
  const slotMasterOwnerIndex: Int32Array = new Int32Array(slotCount);
  for (let slot: number = 0; slot < slotCount; ++slot)
    slotMasterOwnerIndex[slot] = master.owners.indexOf(names[slot]!);

  // Reusable per-frame scratch buffers (zero heap allocations during drags).
  const frameScratch: Float64Array = new Float64Array(12 * totalUniqueStations);
  const slotAxes: IAutoMovieViewAxis.IAxis[] = new Array<IAutoMovieViewAxis.IAxis>(
    slotCount,
  );
  const slotScales: ((station: number) => AutoMovieVector2Tuple)[] = new Array<
    (station: number) => AutoMovieVector2Tuple
  >(slotCount);
  const verbatim: Uint8Array = new Uint8Array(slotCount);

  const coverage: Map<string, IHumanModeACoverageEntry> = new Map();
  for (const [name, total] of totals) {
    const served: boolean = slots.has(name);
    const excluded: number = excludedTally.get(name) ?? 0;
    coverage.set(name, {
      vertices: total,
      covered: served ? total - excluded : 0,
      excluded,
      served,
      ...(served ? {} : { reason: "unmapped-owner" as const }),
    });
  }

  function covers(vertex: number): boolean {
    return (
      vertex === Math.trunc(vertex) &&
      vertex >= 0 &&
      vertex < vertexCount &&
      slotOf[vertex]! >= 0
    );
  }

  function evaluate(
    update: IHumanModeAUpdate,
    out?: Float64Array,
    diagnostics?: IHumanModeADiagnostics,
  ): IHumanShapeScatter {
    for (const key of update.owners.keys())
      if (!slots.has(key))
        throw new Error("mode-a update carries an unserved owner: " + key);
    for (let slot: number = 0; slot < slotCount; ++slot) {
      const entry = update.owners.get(names[slot]!);
      if (entry === undefined)
        throw new Error("mode-a update omits a served owner: " + names[slot]);
      const profile = humanNativeScaleProfileOf(entry.scale);
      const isVerbatim: boolean =
        entry.axis === specs[slot]!.reference &&
        profile !== null &&
        profile.constant !== null &&
        profile.constant[0] === 1 &&
        profile.constant[1] === 1;
      verbatim[slot] = isVerbatim ? 1 : 0;
      slotAxes[slot] = entry.axis;
      slotScales[slot] = entry.scale;
    }

    const positions: Float64Array = out ?? new Float64Array(3 * coveredCount);
    if (positions.length < 3 * coveredCount)
      throw new Error("mode-a output buffer smaller than 3 * covered");

    // Step 1: evaluate axis.at(s) and scale(s) once per unique station per
    // active (non-verbatim) owner.
    for (let slot: number = 0; slot < slotCount; ++slot) {
      if (verbatim[slot] !== 0) {
        if (diagnostics !== undefined) diagnostics.ownersVerbatim += 1;
        continue;
      }
      if (diagnostics !== undefined) {
        diagnostics.ownersEvaluated += 1;
        diagnostics.stationsEvaluated += slotUniqueStations[slot]!.length;
      }
      const axis: IAutoMovieViewAxis.IAxis = slotAxes[slot]!;
      const scaleFn: (station: number) => AutoMovieVector2Tuple =
        slotScales[slot]!;
      const uniqueStations: Float64Array = slotUniqueStations[slot]!;
      const base: number = slotStationBase[slot]!;
      const uCount: number = uniqueStations.length;
      for (let k: number = 0; k < uCount; ++k) {
        const station: number = uniqueStations[k]!;
        const frame: IAutoMovieLoftSectionFrame = axis.at(station);
        const [a, b]: AutoMovieVector2Tuple = scaleFn(station);
        if (!(a > 0 && a < Infinity && b > 0 && b < Infinity))
          throw new Error(
            "mode-a scale ratios must stay positive at owner " + names[slot],
          );
        const [ux, uy, uz]: [number, number, number] = frame.u;
        const [vx, vy, vz]: [number, number, number] = frame.v;
        const f: number = 12 * (base + k);
        frameScratch[f] = frame.origin[0];
        frameScratch[f + 1] = frame.origin[1];
        frameScratch[f + 2] = frame.origin[2];
        frameScratch[f + 3] = a * ux;
        frameScratch[f + 4] = a * uy;
        frameScratch[f + 5] = a * uz;
        frameScratch[f + 6] = b * vx;
        frameScratch[f + 7] = b * vy;
        frameScratch[f + 8] = b * vz;
        frameScratch[f + 9] = uy * vz - uz * vy;
        frameScratch[f + 10] = uz * vx - ux * vz;
        frameScratch[f + 11] = ux * vy - uy * vx;
      }
    }

    // Step 2: evaluate all covered vertices from contiguous typed arrays.
    for (let i: number = 0; i < coveredCount; ++i) {
      const slot: number = coveredSlotOf[i]!;
      const so: number = 3 * i;
      if (verbatim[slot] !== 0) {
        const vo: number = 3 * vertices[i]!;
        positions[so] = masterPositions[vo]!;
        positions[so + 1] = masterPositions[vo + 1]!;
        positions[so + 2] = masterPositions[vo + 2]!;
        continue;
      }
      const f: number = rowFrameOffset[i]!;
      const du: number = coveredDepthsMm[i]!;
      const dv: number = coveredBreadthsMm[i]!;
      const dw: number = coveredAxialsMm[i]!;
      positions[so] =
        (frameScratch[f]! +
          du * frameScratch[f + 3]! +
          dv * frameScratch[f + 6]! +
          dw * frameScratch[f + 9]!) /
        1000;
      positions[so + 1] =
        (frameScratch[f + 1]! +
          du * frameScratch[f + 4]! +
          dv * frameScratch[f + 7]! +
          dw * frameScratch[f + 10]!) /
        1000;
      positions[so + 2] =
        (frameScratch[f + 2]! +
          du * frameScratch[f + 5]! +
          dv * frameScratch[f + 8]! +
          dw * frameScratch[f + 11]!) /
        1000;
    }
    return { vertices, positions };
  }

  function evaluateActive(
    update: IHumanModeAUpdate,
    outPositions: Float64Array,
    dirtyStamp: Uint32Array,
    stampValue: number,
    dirtyList: Uint32Array,
    dirtyCount: number,
    activeOwnerMask: Uint8Array,
    diagnostics?: IHumanModeADiagnostics,
  ): number {
    for (const key of update.owners.keys())
      if (!slots.has(key))
        throw new Error("mode-a update carries an unserved owner: " + key);
    for (let slot: number = 0; slot < slotCount; ++slot) {
      const entry:
        | {
            readonly axis: IAutoMovieViewAxis.IAxis;
            readonly scale: (station: number) => AutoMovieVector2Tuple;
          }
        | undefined = update.owners.get(names[slot]!);
      if (entry === undefined)
        throw new Error("mode-a update omits a served owner: " + names[slot]);
      const profile: ReturnType<typeof humanNativeScaleProfileOf> =
        humanNativeScaleProfileOf(entry.scale);
      const isVerbatim: boolean =
        entry.axis === specs[slot]!.reference &&
        profile !== null &&
        profile.constant !== null &&
        profile.constant[0] === 1 &&
        profile.constant[1] === 1;
      verbatim[slot] = isVerbatim ? 1 : 0;
      slotAxes[slot] = entry.axis;
      slotScales[slot] = entry.scale;
    }

    activeOwnerMask.fill(0);
    let nextDirtyCount: number = dirtyCount;
    for (let slot: number = 0; slot < slotCount; ++slot) {
      if (verbatim[slot] !== 0) {
        if (diagnostics !== undefined) diagnostics.ownersVerbatim += 1;
        continue;
      }
      if (diagnostics !== undefined) {
        diagnostics.ownersEvaluated += 1;
        diagnostics.stationsEvaluated += slotUniqueStations[slot]!.length;
      }
      const axis: IAutoMovieViewAxis.IAxis = slotAxes[slot]!;
      const scaleFn: (station: number) => AutoMovieVector2Tuple =
        slotScales[slot]!;
      const uniqueStations: Float64Array = slotUniqueStations[slot]!;
      const base: number = slotStationBase[slot]!;
      const uCount: number = uniqueStations.length;
      for (let k: number = 0; k < uCount; ++k) {
        const station: number = uniqueStations[k]!;
        const frame: IAutoMovieLoftSectionFrame = axis.at(station);
        const [a, b]: AutoMovieVector2Tuple = scaleFn(station);
        if (!(a > 0 && a < Infinity && b > 0 && b < Infinity))
          throw new Error(
            "mode-a scale ratios must stay positive at owner " + names[slot],
          );
        const [ux, uy, uz]: [number, number, number] = frame.u;
        const [vx, vy, vz]: [number, number, number] = frame.v;
        const f: number = 12 * (base + k);
        frameScratch[f] = frame.origin[0];
        frameScratch[f + 1] = frame.origin[1];
        frameScratch[f + 2] = frame.origin[2];
        frameScratch[f + 3] = a * ux;
        frameScratch[f + 4] = a * uy;
        frameScratch[f + 5] = a * uz;
        frameScratch[f + 6] = b * vx;
        frameScratch[f + 7] = b * vy;
        frameScratch[f + 8] = b * vz;
        frameScratch[f + 9] = uy * vz - uz * vy;
        frameScratch[f + 10] = uz * vx - ux * vz;
        frameScratch[f + 11] = ux * vy - uy * vx;
      }

      const start: number = slotVertexStarts[slot]!;
      const end: number = slotVertexStarts[slot + 1]!;
      let slotMoved: boolean = false;
      for (let idx: number = start; idx < end; ++idx) {
        const i: number = slotCoveredIndices[idx]!;
        const v: number = vertices[i]!;
        const vo: number = 3 * v;
        const f: number = rowFrameOffset[i]!;
        const du: number = coveredDepthsMm[i]!;
        const dv: number = coveredBreadthsMm[i]!;
        const dw: number = coveredAxialsMm[i]!;
        const px: number =
          (frameScratch[f]! +
            du * frameScratch[f + 3]! +
            dv * frameScratch[f + 6]! +
            dw * frameScratch[f + 9]!) /
          1000;
        const py: number =
          (frameScratch[f + 1]! +
            du * frameScratch[f + 4]! +
            dv * frameScratch[f + 7]! +
            dw * frameScratch[f + 10]!) /
          1000;
        const pz: number =
          (frameScratch[f + 2]! +
            du * frameScratch[f + 5]! +
            dv * frameScratch[f + 8]! +
            dw * frameScratch[f + 11]!) /
          1000;
        if (
          px !== masterPositions[vo] ||
          py !== masterPositions[vo + 1] ||
          pz !== masterPositions[vo + 2]
        ) {
          slotMoved = true;
          outPositions[vo] = px;
          outPositions[vo + 1] = py;
          outPositions[vo + 2] = pz;
          if (dirtyStamp[v] !== stampValue) {
            dirtyStamp[v] = stampValue;
            dirtyList[nextDirtyCount] = v;
            nextDirtyCount += 1;
          }
        }
      }
      if (slotMoved) {
        const masterOwner: number = slotMasterOwnerIndex[slot]!;
        if (masterOwner >= 0) activeOwnerMask[masterOwner] = 1;
      }
    }
    return nextDirtyCount;
  }

  return {
    vertices,
    covered: coveredCount,
    ownerCount: slotCount,
    uniqueStationCount: totalUniqueStations,
    recoveredDomainCount,
    coverage,
    covers,
    evaluate,
    evaluateActive,
  };
}

/** Admission slack around the normalized station interval [0, 1]. */
const STATION_EPSILON: number = 1e-9;

/** Wrap an angle into [0, one turn). */
function wrapTurn(angle: number): number {
  const rest: number = angle % TURN;
  return rest < 0 ? rest + TURN : rest;
}

/**
 * Window membership under the relief convention: the phase width is the
 * wrapped endpoint difference, with equal endpoints or a whole-turn
 * difference selecting the full turn. Stations compare in millimetres. The
 * relief height and its first two partials vanish at the window edge, so a
 * vertex exactly on the boundary is served equally by either classification.
 */
function insideWindow(
  station: number,
  phase: number,
  window: Pick<IAutoMovieLoftRelief, "stations" | "phases">,
): boolean {
  if (station < window.stations.start || station > window.stations.end)
    return false;
  const width: number = wrapTurn(window.phases.end - window.phases.start);
  return width === 0 || wrapTurn(phase - window.phases.start) <= width;
}

function readMasterStationDomain(
  domains: IHumanModeAMaster["stationDomains"],
  name: string,
): IHumanModeAStationDomain | undefined {
  if (domains === undefined) return undefined;
  if (domains instanceof Map) return domains.get(name);
  return (domains as Readonly<Record<string, IHumanModeAStationDomain>>)[name];
}

function validateDomain(
  domain: IHumanModeAStationDomain,
  name: string,
): IHumanModeAStationDomain {
  if (domain.maximum < domain.minimum)
    throw new Error("mode-a owner has an inverted domain: " + name);
  return domain;
}
