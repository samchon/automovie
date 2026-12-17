import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanModeBDiagnostics } from "./IHumanModeBDiagnostics";
import type { IHumanModeBEvaluator } from "./IHumanModeBEvaluator";
import type { IHumanModeBResult } from "./IHumanModeBResult";

/**
 * Prepare a Mode-B linear shape-basis evaluator over a fixed master topology
 * (`V(beta) = V_0 + sum_k beta_k B_k`) (#5154).
 *
 * Follows the Anny (`naver/anny` `8f35dc2`, `src/anny/models/rigged_model.py`
 * and `src/anny/skinning/skinning.py`: `apply_linear_blendshape`) fixed-topology
 * blendshape standard: basis components are validated and packed once into
 * contiguous typed arrays, zero weights skip all arithmetic and copy the base
 * rest positions bit-identically, and optional `jointDeltas` accumulate linear
 * segment-origin offsets concurrently.
 *
 * @param masterPositions Neutral master rest positions in metres, packed xyz.
 * @param basis Validated fixed-topology shape basis bank.
 * @returns Prepared Mode-B evaluator.
 */
export function prepareHumanModeBEvaluator(
  masterPositions: ArrayLike<number>,
  basis: IHumanModeBBasis,
): IHumanModeBEvaluator {
  if (masterPositions.length % 3 !== 0)
    throw new Error("mode-b master positions must pack complete xyz triples");
  const vertexCount: number = masterPositions.length / 3;
  if (basis.vertexCount !== vertexCount)
    throw new Error(
      `mode-b basis vertexCount (${basis.vertexCount}) does not match master (${vertexCount})`,
    );

  const master: Float64Array = Float64Array.from(masterPositions);
  const names: string[] = [];
  const nameToSlot: Map<string, number> = new Map();
  const packedEntries: IPackedEntry[] = [];

  for (const entry of basis.entries) {
    if (nameToSlot.has(entry.name))
      throw new Error(`mode-b basis contains duplicate component "${entry.name}"`);
    const indices: Uint32Array | null = entry.indices;
    if (indices !== null) {
      if (entry.deltas.length !== 3 * indices.length)
        throw new Error(
          `mode-b sparse component "${entry.name}" delta length (${entry.deltas.length}) does not match 3 * indices (${3 * indices.length})`,
        );
      let prev: number = -1;
      for (let k: number = 0; k < indices.length; ++k) {
        const v: number = indices[k]!;
        if (v >= vertexCount)
          throw new Error(
            `mode-b sparse component "${entry.name}" vertex index ${v} out of range [0, ${vertexCount})`,
          );
        if (v <= prev)
          throw new Error(
            `mode-b sparse component "${entry.name}" indices must be strictly ascending`,
          );
        prev = v;
      }
    } else if (entry.deltas.length !== 3 * vertexCount) {
      throw new Error(
        `mode-b dense component "${entry.name}" delta length (${entry.deltas.length}) does not match 3 * vertexCount (${3 * vertexCount})`,
      );
    }
    const jointEntries: readonly [string, number, number, number][] =
      entry.jointDeltas === undefined
        ? []
        : [...entry.jointDeltas.entries()].map(
            ([joint, offset]: [string, AutoMovieVector3Tuple]): [
              string,
              number,
              number,
              number,
            ] => [joint, offset[0], offset[1], offset[2]],
          );
    nameToSlot.set(entry.name, packedEntries.length);
    names.push(entry.name);
    packedEntries.push({
      name: entry.name,
      indices: indices === null ? null : new Uint32Array(indices),
      deltas: new Float32Array(entry.deltas),
      jointEntries,
    });
  }

  const slotCount: number = packedEntries.length;
  const activeWeights: Float64Array = new Float64Array(slotCount);

  function readWeights(
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
  ): boolean {
    activeWeights.fill(0);
    let anyActive: boolean = false;
    if (weights instanceof Map) {
      for (const [name, weight] of weights) {
        const slot: number | undefined = nameToSlot.get(name);
        if (slot === undefined)
          throw new Error(`mode-b update references unknown component "${name}"`);
        if (!Number.isFinite(weight))
          throw new Error("mode-b weight must be finite for " + name);
        activeWeights[slot] = weight;
        if (weight !== 0) anyActive = true;
      }
    } else {
      const record: Readonly<Record<string, number>> = weights as Readonly<
        Record<string, number>
      >;
      for (const name of Object.keys(record)) {
        const slot: number | undefined = nameToSlot.get(name);
        if (slot === undefined)
          throw new Error(`mode-b update references unknown component "${name}"`);
        const weight: number = record[name]!;
        if (!Number.isFinite(weight))
          throw new Error("mode-b weight must be finite for " + name);
        activeWeights[slot] = weight;
        if (weight !== 0) anyActive = true;
      }
    }
    return anyActive;
  }

  function apply(
    basePositions: ArrayLike<number>,
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
    out?: Float64Array,
    diagnostics?: IHumanModeBDiagnostics,
  ): IHumanModeBResult {
    const length: number = 3 * vertexCount;
    if (basePositions.length !== length)
      throw new Error(
        `mode-b basePositions length (${basePositions.length}) does not match 3 * vertexCount (${length})`,
      );
    const positions: Float64Array = out ?? new Float64Array(length);
    if (positions.length < length)
      throw new Error("mode-b output buffer smaller than 3 * vertexCount");
    const anyActive: boolean = readWeights(weights);
    if (positions !== basePositions) {
      if (basePositions instanceof Float64Array)
        positions.set(basePositions, 0);
      else for (let i: number = 0; i < length; ++i)
        positions[i] = basePositions[i]!;
    }
    const jointOffsets: Map<string, AutoMovieVector3Tuple> = new Map();
    if (!anyActive) return { positions, jointOffsets, identity: true };

    for (let s: number = 0; s < slotCount; ++s) {
      const w: number = activeWeights[s]!;
      if (w === 0) continue;
      if (diagnostics !== undefined) diagnostics.componentsActive += 1;
      const entry: IPackedEntry = packedEntries[s]!;
      const deltas: Float32Array = entry.deltas;
      const indices: Uint32Array | null = entry.indices;
      if (indices === null) {
        for (let i: number = 0; i < length; ++i)
          positions[i] = positions[i]! + w * deltas[i]!;
      } else {
        const count: number = indices.length;
        for (let k: number = 0; k < count; ++k) {
          const dst: number = 3 * indices[k]!;
          const src: number = 3 * k;
          positions[dst] = positions[dst]! + w * deltas[src]!;
          positions[dst + 1] = positions[dst + 1]! + w * deltas[src + 1]!;
          positions[dst + 2] = positions[dst + 2]! + w * deltas[src + 2]!;
        }
      }
      for (const [joint, dx, dy, dz] of entry.jointEntries) {
        const prev: AutoMovieVector3Tuple | undefined = jointOffsets.get(joint);
        if (prev === undefined)
          jointOffsets.set(joint, [w * dx, w * dy, w * dz]);
        else {
          prev[0] += w * dx;
          prev[1] += w * dy;
          prev[2] += w * dz;
        }
      }
    }
    return { positions, jointOffsets, identity: false };
  }

  function evaluate(
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
    out?: Float64Array,
  ): IHumanModeBResult {
    return apply(master, weights, out);
  }

  function toMorphTargets(): IAutoMovieMeshMorphTarget[] {
    return packedEntries.map(
      (entry: IPackedEntry): IAutoMovieMeshMorphTarget => ({
        name: entry.name,
        ...(entry.indices === null ? {} : { indices: new Uint32Array(entry.indices) }),
        positions: new Float32Array(entry.deltas),
        normals: null,
      }),
    );
  }

  function applyActive(
    outPositions: Float64Array,
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
    dirtyStamp: Uint32Array,
    stampValue: number,
    dirtyList: Uint32Array,
    dirtyCount: number,
    diagnostics?: IHumanModeBDiagnostics,
  ): {
    readonly result: IHumanModeBResult;
    readonly dirtyCount: number;
    readonly allDirty: boolean;
  } {
    const length: number = 3 * vertexCount;
    if (outPositions.length < length)
      throw new Error("mode-b output buffer smaller than 3 * vertexCount");
    const anyActive: boolean = readWeights(weights);
    const jointOffsets: Map<string, AutoMovieVector3Tuple> = new Map();
    if (!anyActive)
      return {
        result: { positions: outPositions, jointOffsets, identity: true },
        dirtyCount,
        allDirty: false,
      };

    let nextDirtyCount: number = dirtyCount;
    let allDirty: boolean = false;
    for (let s: number = 0; s < slotCount; ++s) {
      const w: number = activeWeights[s]!;
      if (w === 0) continue;
      if (diagnostics !== undefined) diagnostics.componentsActive += 1;
      const entry: IPackedEntry = packedEntries[s]!;
      const deltas: Float32Array = entry.deltas;
      const indices: Uint32Array | null = entry.indices;
      if (indices === null) {
        allDirty = true;
        for (let i: number = 0; i < length; ++i)
          outPositions[i] = outPositions[i]! + w * deltas[i]!;
      } else {
        const count: number = indices.length;
        for (let k: number = 0; k < count; ++k) {
          const v: number = indices[k]!;
          const dst: number = 3 * v;
          const src: number = 3 * k;
          const dx: number = w * deltas[src]!;
          const dy: number = w * deltas[src + 1]!;
          const dz: number = w * deltas[src + 2]!;
          if (dx === 0 && dy === 0 && dz === 0) continue;
          outPositions[dst] = outPositions[dst]! + dx;
          outPositions[dst + 1] = outPositions[dst + 1]! + dy;
          outPositions[dst + 2] = outPositions[dst + 2]! + dz;
          if (!allDirty && dirtyStamp[v] !== stampValue) {
            dirtyStamp[v] = stampValue;
            dirtyList[nextDirtyCount] = v;
            nextDirtyCount += 1;
          }
        }
      }
      for (const [joint, dx, dy, dz] of entry.jointEntries) {
        const prev: AutoMovieVector3Tuple | undefined = jointOffsets.get(joint);
        if (prev === undefined)
          jointOffsets.set(joint, [w * dx, w * dy, w * dz]);
        else {
          prev[0] += w * dx;
          prev[1] += w * dy;
          prev[2] += w * dz;
        }
      }
    }
    return {
      result: { positions: outPositions, jointOffsets, identity: false },
      dirtyCount: nextDirtyCount,
      allDirty,
    };
  }

  return {
    vertexCount,
    names,
    evaluate,
    apply,
    applyActive,
    toMorphTargets,
  };
}

interface IPackedEntry {
  readonly name: string;
  readonly indices: Uint32Array | null;
  readonly deltas: Float32Array;
  readonly jointEntries: readonly [string, number, number, number][];
}
