import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

import { prepareLocateHumanSkinPoint } from "../skin-rig/prepareLocateHumanSkinPoint";
import type { IHumanModeAMaster } from "./IHumanModeAMaster";
import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanModeBBasisEntry } from "./IHumanModeBBasisEntry";
import type { IHumanModeBSampleOptions } from "./IHumanModeBSampleOptions";
import type { IHumanModeBSampleVariant } from "./IHumanModeBSampleVariant";

/**
 * Sample one or more realized variant surfaces onto a fixed master topology to
 * build a compact sparse Mode-B shape basis bank `B_k` (#5154).
 *
 * When a variant shares the master's exact vertex count, owners and material
 * coordinates, deltas are computed in O(N) by direct subtraction. When a
 * variant was re-tessellated with a different vertex count or connectivity (as
 * from `AutoMovieGeometryConstruction.realize`), each master vertex's invariant
 * `(owner, station, phase)` material coordinate is located on the variant
 * surface via {@link prepareLocateHumanSkinPoint} and barycentrically
 * interpolated so the emitted basis remains locked to the master topology.
 *
 * @param master Fixed master topology at neutral parameters.
 * @param variants Sampled variants at non-zero perturbations `step`.
 * @param options Optional sparse cutoff and neutral segment frames.
 * @returns Compact sparse Mode-B basis bank on the master topology.
 */
export function sampleHumanModeBBasis(
  master: IHumanModeAMaster,
  variants: readonly IHumanModeBSampleVariant[],
  options?: IHumanModeBSampleOptions,
): IHumanModeBBasis {
  if (master.positions.length % 3 !== 0)
    throw new Error("mode-b master positions must pack complete xyz triples");
  const vertexCount: number = master.positions.length / 3;
  if (master.coordinates.length !== 3 * vertexCount)
    throw new Error(
      "mode-b master coordinates must hold [owner, station, phase] per vertex",
    );
  const threshold: number = options?.threshold ?? DEFAULT_SHIFT_THRESHOLD_M;
  if (threshold < 0)
    throw new Error("mode-b sampling threshold must be non-negative");
  const thresholdSq: number = threshold * threshold;
  const masterFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> | undefined =
    options?.masterFrames;

  const entries: IHumanModeBBasisEntry[] = [];
  const seenNames: Set<string> = new Set();

  for (const variant of variants) {
    if (seenNames.has(variant.name))
      throw new Error(`mode-b sampling received duplicate variant "${variant.name}"`);
    seenNames.add(variant.name);
    if (variant.step === 0)
      throw new Error(`mode-b variant "${variant.name}" requires non-zero step`);
    if (variant.positions.length % 3 !== 0)
      throw new Error(
        `mode-b variant "${variant.name}" positions must pack complete xyz triples`,
      );
    const variantVertices: number = variant.positions.length / 3;
    if (variant.coordinates.length !== 3 * variantVertices)
      throw new Error(
        `mode-b variant "${variant.name}" coordinates must hold [owner, station, phase] per vertex`,
      );

    const invStep: number = 1 / variant.step;
    const direct: boolean = hasIdenticalMaterialLayout(master, variant);
    const locate:
      | ReturnType<typeof prepareLocateHumanSkinPoint>
      | undefined = direct
        ? undefined
        : prepareLocateHumanSkinPoint({
            coordinates: variant.coordinates,
            owners: variant.owners,
            indices: variant.indices,
          });

    const movedIndices: number[] = [];
    const movedDeltas: number[] = [];
    const variantOwnerSet: Set<string> = new Set(variant.owners);

    for (let v: number = 0; v < vertexCount; ++v) {
      const m0: number = master.positions[3 * v]!;
      const m1: number = master.positions[3 * v + 1]!;
      const m2: number = master.positions[3 * v + 2]!;
      let vx: number;
      let vy: number;
      let vz: number;
      if (direct) {
        vx = variant.positions[3 * v]!;
        vy = variant.positions[3 * v + 1]!;
        vz = variant.positions[3 * v + 2]!;
      } else {
        const oi: number = master.coordinates[3 * v]!;
        const owner: string = master.owners[oi]!;
        if (!variantOwnerSet.has(owner)) continue;
        const hit: IAutoMovieHumanSkinPoint = locate!({
          owner,
          station: master.coordinates[3 * v + 1]!,
          phase: master.coordinates[3 * v + 2]!,
        });
        const [a, b, c]: readonly [number, number, number] = hit.vertices;
        const [wa, wb, wc]: readonly [number, number, number] = hit.weights;
        vx =
          wa * variant.positions[3 * a]! +
          wb * variant.positions[3 * b]! +
          wc * variant.positions[3 * c]!;
        vy =
          wa * variant.positions[3 * a + 1]! +
          wb * variant.positions[3 * b + 1]! +
          wc * variant.positions[3 * c + 1]!;
        vz =
          wa * variant.positions[3 * a + 2]! +
          wb * variant.positions[3 * b + 2]! +
          wc * variant.positions[3 * c + 2]!;
      }
      const dx: number = (vx - m0) * invStep;
      const dy: number = (vy - m1) * invStep;
      const dz: number = (vz - m2) * invStep;
      const sq: number = dx * dx + dy * dy + dz * dz;
      if (sq < thresholdSq || sq === 0) continue;
      movedIndices.push(v);
      movedDeltas.push(dx, dy, dz);
    }

    let jointDeltas: Map<string, AutoMovieVector3Tuple> | undefined;
    if (variant.frames !== undefined && masterFrames !== undefined) {
      for (const [name, baseFrame] of masterFrames) {
        const nextFrame: IAutoMovieHumanSegmentFrame | undefined =
          variant.frames.get(name);
        if (nextFrame === undefined) continue;
        const jx: number = (nextFrame.origin[0] -
          baseFrame.origin[0]) *
          invStep;
        const jy: number = (nextFrame.origin[1] -
          baseFrame.origin[1]) *
          invStep;
        const jz: number = (nextFrame.origin[2] -
          baseFrame.origin[2]) *
          invStep;
        if (jx === 0 && jy === 0 && jz === 0) continue;
        jointDeltas ??= new Map();
        jointDeltas.set(name, [jx, jy, jz]);
      }
    }

    entries.push({
      name: variant.name,
      indices: new Uint32Array(movedIndices),
      deltas: new Float32Array(movedDeltas),
      ...(jointDeltas === undefined ? {} : { jointDeltas }),
    });
  }

  return { vertexCount, entries };
}

/** Default sparse delta cutoff in metres, matching MPFB2's 0.01 mm floor. */
const DEFAULT_SHIFT_THRESHOLD_M: number = 1e-5;

function hasIdenticalMaterialLayout(
  master: IHumanModeAMaster,
  variant: IHumanModeBSampleVariant,
): boolean {
  if (master.positions.length !== variant.positions.length) return false;
  if (master.owners.length !== variant.owners.length) return false;
  for (let i: number = 0; i < master.owners.length; ++i)
    if (master.owners[i] !== variant.owners[i]) return false;
  const len: number = master.coordinates.length;
  for (let i: number = 0; i < len; ++i)
    if (master.coordinates[i] !== variant.coordinates[i]) return false;
  return true;
}
