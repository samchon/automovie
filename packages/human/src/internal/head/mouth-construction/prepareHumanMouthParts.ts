import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionSeed,
  IAutoMovieHumanConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import type { IHumanMouthAssembly } from "./IHumanMouthAssembly";
import type { IHumanMouthPreparationOptions } from "./IHumanMouthPreparationOptions";

/**
 * Merge the teeth into their arch before separating enamel and gingiva for
 * shading. The root dies inside the gum. The collar covers a quarter of the
 * cervical shoulder on either side (docs/sources/makehuman-oral-proxies.md).
 *
 * @param mouth The placed arches.
 * @param parts Their lofts, the two gum sources and the tongue.
 * @param chord Surface chord tolerance in metres.
 * @param options Optional LOD overrides for collar resolution and display grids.
 * @returns Independent arch builders and the full material assembly. The
 *   latter reuses any arch already read for seam inspection.
 */
export function prepareHumanMouthParts(
  mouth: IAutoMovieHumanOralAnatomy,
  parts: readonly IAutoMovieViewPart[],
  chord: number,
  options?: IHumanMouthPreparationOptions,
): IHumanMouthAssembly {
  if (!(chord > 0 && Number.isFinite(chord)))
    throw new RangeError("mouth chord must be finite and positive");
  const sources: Map<string, IAutoMovieViewPart> = new Map(
    parts.map((part: IAutoMovieViewPart): [string, IAutoMovieViewPart] => [
      part.name,
      part,
    ]),
  );
  const resolvedGrid: Map<string, IAutoMovieConstructionRealization.IFaceGrid> | undefined =
    buildMouthGrid(mouth, options);
  function leaf(name: string): IAutoMovieConstructionNode {
    return { name, type: "source", source: name };
  }
  function realize(
    name: string,
    root: IAutoMovieConstructionNode,
    scopedSources: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IAutoMovieConstructionRealization.IRealization {
    const realizationProfile:
      | AutoMovieGeometryConstruction.IRealizationProfile
      | undefined =
      options?.onRealizeProfile === undefined
        ? undefined
        : AutoMovieGeometryConstruction.createRealizationProfile();
    const result: IAutoMovieConstructionRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name, root },
        {
          chord,
          ...(options?.chords === undefined ? {} : { chords: options.chords }),
          ...(resolvedGrid === undefined ? {} : { grid: resolvedGrid }),
          sources: scopedSources,
          ...(realizationProfile === undefined
            ? {}
            : { profile: realizationProfile }),
        },
      );
    if (
      realizationProfile !== undefined &&
      options?.onRealizeProfile !== undefined
    )
      options.onRealizeProfile(name, realizationProfile);
    return result;
  }
  const arches: Partial<Record<"upper" | "lower", [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece]>> = {};
  function arch(
    jaw: "upper" | "lower",
  ): [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece] {
    if (arches[jaw]) return arches[jaw];
    const hostFace: string = `mouth.gum.${jaw}`;
    const jawSources: Map<string, IAutoMovieViewPart> = new Map<
      string,
      IAutoMovieViewPart
    >();
    const gumPart: IAutoMovieViewPart | undefined = sources.get(hostFace);
    if (gumPart !== undefined) jawSources.set(hostFace, gumPart);
    const gumAxisSamples: IGumAxisSamples | null =
      gumPart === undefined ? null : sampleGumAxis(gumPart);
    let host: IAutoMovieConstructionNode = leaf(hostFace);
    for (const tooth of mouth.teeth) {
      if (tooth.jaw !== jaw) continue;
      const partFace: string = `mouth.tooth.${tooth.name}`;
      const toothPart: IAutoMovieViewPart | undefined = sources.get(partFace);
      if (toothPart !== undefined) jawSources.set(partFace, toothPart);
      const breadth: number = (tooth.crown.width - tooth.crown.neck) / 8;
      const seed: IAutoMovieConstructionSeed | undefined =
        toothPart !== undefined &&
        gumPart !== undefined &&
        gumAxisSamples !== null
          ? computeOralCollarPointSeed(
              tooth,
              toothPart,
              gumPart,
              gumAxisSamples,
              partFace,
              hostFace,
            )
          : undefined;
      host = AutoMovieHumanRootMerge.merge({
        name: `collar.${tooth.name}`, host, hostFace, part: leaf(partFace), partFace,
        chords: [breadth, breadth, breadth, breadth],
        scale: 1, along: false, mirrored: false,
        columns: options?.collarColumns ?? sources.get(partFace)!.samples,
        rows: options?.collarRows ?? 4,
        ...(seed === undefined ? {} : { seed }),
      });
    }
    const { mesh, diagnostics }: IAutoMovieConstructionRealization.IRealization =
      realize(`mouth.arch.${jaw}`, host, jawSources);
    const enamel: IAutoMovieHumanConstruction.IPiece = {
      name: `mouth.teeth.${jaw}`,
      positions: [],
      indices: [],
      diagnostics: [],
    };
    const gum: IAutoMovieHumanConstruction.IPiece = {
      name: hostFace,
      positions: [],
      indices: [],
      diagnostics: [],
    };
    for (const { node, contract, detail } of diagnostics)
      gum.diagnostics.push(`${node} (${contract}): ${detail}`);
    const crown: Uint8Array = new Uint8Array(mesh.owners.length);
    for (let o: number = 0; o < mesh.owners.length; ++o)
      if (mesh.owners[o]!.startsWith("mouth.tooth.")) crown[o] = 1;
    const vertexCount: number = mesh.positions.length / 3;
    const enamelRemap: Int32Array = new Int32Array(vertexCount).fill(-1);
    const gumRemap: Int32Array = new Int32Array(vertexCount).fill(-1);
    const meshPositions: readonly number[] = mesh.positions;
    const meshIndices: readonly number[] = mesh.indices;
    const meshCoords: readonly number[] = mesh.coordinates;
    // Assign a boundary triangle by majority. The material seam duplicates
    // the same positions and both pieces ride the same rigid jaw transform.
    for (let i: number = 0; i < meshIndices.length; i += 3) {
      const v0: number = meshIndices[i]!;
      const v1: number = meshIndices[i + 1]!;
      const v2: number = meshIndices[i + 2]!;
      const count: number =
        crown[meshCoords[3 * v0]!]! +
        crown[meshCoords[3 * v1]!]! +
        crown[meshCoords[3 * v2]!]!;
      const isEnamel: boolean = count >= 2;
      const piece: IAutoMovieHumanConstruction.IPiece = isEnamel ? enamel : gum;
      const remap: Int32Array = isEnamel ? enamelRemap : gumRemap;
      for (let k: number = i; k < i + 3; ++k) {
        const v: number = meshIndices[k]!;
        let index: number = remap[v]!;
        if (index < 0) {
          index = piece.positions.length / 3;
          remap[v] = index;
          const off: number = 3 * v;
          piece.positions.push(
            meshPositions[off]!,
            meshPositions[off + 1]!,
            meshPositions[off + 2]!,
          );
        }
        piece.indices.push(index);
      }
    }
    arches[jaw] = [enamel, gum];
    return arches[jaw];
  }
  let pieces: IAutoMovieHumanConstruction.IPiece[] | undefined;
  function assemble(): IAutoMovieHumanConstruction.IPiece[] {
    if (pieces) return pieces;
    const [top, maxilla]: [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece] = arch(
      "upper",
    );
    const [bottom, mandible]: [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece] = arch(
      "lower",
    );
    pieces = [top, bottom, maxilla, mandible, realizeTongue()];
    return pieces;
  }
  function realizeTongue(): IAutoMovieHumanConstruction.IPiece {
    const name: string = "mouth.tongue";
    const tongueSources: Map<string, IAutoMovieViewPart> = new Map<
      string,
      IAutoMovieViewPart
    >();
    const tonguePart: IAutoMovieViewPart | undefined = sources.get(name);
    if (tonguePart !== undefined) tongueSources.set(name, tonguePart);
    const tongue: IAutoMovieConstructionRealization.IRealization = realize(
      name,
      leaf(name),
      tongueSources,
    );
    return {
      name,
      positions: tongue.mesh.positions,
      indices: tongue.mesh.indices,
      diagnostics: tongue.diagnostics.map(
        (
          { node, contract, detail }: IAutoMovieConstructionDiagnostic,
        ): string =>
          `${node} (${contract}): ${detail}`,
      ),
    };
  }
  return { arch, tongue: realizeTongue, assemble };
}

/** Expand per-category mouth LOD grids onto every tooth, gum and tongue owner name. */
function buildMouthGrid(
  mouth: IAutoMovieHumanOralAnatomy,
  options: IHumanMouthPreparationOptions | undefined,
): Map<string, IAutoMovieConstructionRealization.IFaceGrid> | undefined {
  if (
    options === undefined ||
    (options.grid === undefined &&
      options.crownGrid === undefined &&
      options.gumGrid === undefined &&
      options.tongueGrid === undefined)
  )
    return undefined;
  const map: Map<string, IAutoMovieConstructionRealization.IFaceGrid> = new Map();
  if (options.crownGrid !== undefined) {
    for (const tooth of mouth.teeth)
      map.set(`mouth.tooth.${tooth.name}`, options.crownGrid);
  }
  if (options.gumGrid !== undefined) {
    map.set("mouth.gum.upper", options.gumGrid);
    map.set("mouth.gum.lower", options.gumGrid);
  }
  if (options.tongueGrid !== undefined)
    map.set("mouth.tongue", options.tongueGrid);
  if (options.grid !== undefined) {
    for (const [name, spec] of options.grid) map.set(name, spec);
  }
  return map;
}

interface IGumAxisSamples {
  readonly stations: Float64Array;
  readonly ox: Float64Array;
  readonly oy: Float64Array;
  readonly oz: Float64Array;
  readonly minStation: number;
  readonly maxStation: number;
}

/** Pre-sample interior stations of one jaw's gum axis once for O(N) seed projection. */
function sampleGumAxis(gumPart: IAutoMovieViewPart): IGumAxisSamples | null {
  const raw: readonly number[] = gumPart.stations;
  if (raw.length < 3) return null;
  const count: number = raw.length - 2;
  const stations: Float64Array = new Float64Array(count);
  const ox: Float64Array = new Float64Array(count);
  const oy: Float64Array = new Float64Array(count);
  const oz: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const s: number = raw[i + 1]!;
    const frame: IAutoMovieLoftSectionFrame = gumPart.axis.at(s);
    stations[i] = s;
    ox[i] = frame.origin[0];
    oy[i] = frame.origin[1];
    oz[i] = frame.origin[2];
  }
  return {
    stations,
    ox,
    oy,
    oz,
    minStation: stations[0]!,
    maxStation: stations[count - 1]!,
  };
}

/**
 * Analytical point seed for one tooth-to-gum cervical merge at `part.phase = 0`
 * (preserving the exact `t0 = 0` phase-parameterized trace lattice).
 *
 * Each crown starts `stub = HUMAN_MOUTH_PRIOR_GINGIVA / 2` mm inside the gum
 * (`humanToothCrown`), so `station = stub` lies on `tooth.neck` where the crown
 * exits the occlusal wall of `mouth.gum.<jaw>`. Projecting the phase-0 neck
 * boundary point onto the gum axis supplies a close starting chart point for
 * `solidTraceSolveSolve`'s 4D damped Newton polish, avoiding the root-apex
 * distance tie against the apical roof of upper gums during coarse search.
 */
function computeOralCollarPointSeed(
  tooth: IAutoMovieHumanToothPlacement,
  toothPart: IAutoMovieViewPart,
  gumPart: IAutoMovieViewPart,
  gumSamples: IGumAxisSamples,
  partFace: string,
  hostFace: string,
): IAutoMovieConstructionSeed | undefined {
  const toothStations: readonly number[] = toothPart.stations;
  if (toothStations.length < 2) return undefined;
  const stub: number = HUMAN_MOUTH_PRIOR_GINGIVA / 2;
  const first: number = toothStations[0]!;
  const last: number = toothStations[toothStations.length - 1]!;
  if (!(stub > first && stub < last)) return undefined;

  const toothFrame: IAutoMovieLoftSectionFrame = toothPart.axis.at(stub);
  const halfNeck: number = tooth.crown.neck / 2;
  const px: number = toothFrame.origin[0] + halfNeck * toothFrame.u[0];
  const py: number = toothFrame.origin[1] + halfNeck * toothFrame.u[1];
  const pz: number = toothFrame.origin[2] + halfNeck * toothFrame.u[2];

  const count: number = gumSamples.stations.length;
  let bestIndex: number = -1;
  let bestDistSq: number = Infinity;
  for (let i: number = 0; i < count; ++i) {
    const dx: number = gumSamples.ox[i]! - px;
    const dy: number = gumSamples.oy[i]! - py;
    const dz: number = gumSamples.oz[i]! - pz;
    const dSq: number = dx * dx + dy * dy + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIndex = i;
    }
  }
  if (bestIndex < 0) return undefined;

  let sGum: number = gumSamples.stations[bestIndex]!;
  // Refine station along the gum axis tangent `t = v x u` (right-handed minimal
  // frame has `v = u x t`, so `v x u = +t`).
  for (let iter: number = 0; iter < 2; ++iter) {
    const frame: IAutoMovieLoftSectionFrame = gumPart.axis.at(sGum);
    const tx: number = frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1];
    const ty: number = frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2];
    const tz: number = frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0];
    const dx: number = px - frame.origin[0];
    const dy: number = py - frame.origin[1];
    const dz: number = pz - frame.origin[2];
    const ds: number = dx * tx + dy * ty + dz * tz;
    sGum = Math.max(
      gumSamples.minStation,
      Math.min(gumSamples.maxStation, sGum + ds),
    );
  }
  const gumFrame: IAutoMovieLoftSectionFrame = gumPart.axis.at(sGum);
  const dx: number = px - gumFrame.origin[0];
  const dy: number = py - gumFrame.origin[1];
  const dz: number = pz - gumFrame.origin[2];
  const uComp: number =
    dx * gumFrame.u[0] + dy * gumFrame.u[1] + dz * gumFrame.u[2];
  const vComp: number =
    dx * gumFrame.v[0] + dy * gumFrame.v[1] + dz * gumFrame.v[2];
  if (!(Math.hypot(uComp, vComp) > 1e-6)) return undefined;
  const rawPhase: number = Math.atan2(vComp, uComp);
  const hostPhase: number = rawPhase < 0 ? rawPhase + 2 * Math.PI : rawPhase;
  return {
    type: "point",
    partFace,
    hostFace,
    part: { station: stub / 1000, phase: 0 },
    host: { station: sGum / 1000, phase: hostPhase },
  };
}
