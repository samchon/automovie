import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanRootMerge } from "../../../generation/AutoMovieHumanRootMerge";
import type { IHumanMouthAssembly } from "./IHumanMouthAssembly";
import type { IHumanMouthPiece } from "./IHumanMouthPiece";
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
      | AutoMovieCoreConstruction.IRealizationProfile
      | undefined =
      options?.onRealizeProfile === undefined
        ? undefined
        : AutoMovieCoreConstruction.createRealizationProfile();
    const result: IAutoMovieConstructionRealization.IRealization =
      AutoMovieCoreConstruction.realize(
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
    if (realizationProfile !== undefined && options?.onRealizeProfile !== undefined)
      options.onRealizeProfile(name, realizationProfile);
    return result;
  }
  const arches: Partial<Record<"upper" | "lower", [IHumanMouthPiece, IHumanMouthPiece]>> = {};
  function arch(jaw: "upper" | "lower"): [IHumanMouthPiece, IHumanMouthPiece] {
    if (arches[jaw]) return arches[jaw];
    const hostFace: string = `mouth.gum.${jaw}`;
    const jawSources: Map<string, IAutoMovieViewPart> = new Map<
      string,
      IAutoMovieViewPart
    >();
    const gumPart: IAutoMovieViewPart | undefined = sources.get(hostFace);
    if (gumPart !== undefined) jawSources.set(hostFace, gumPart);
    let host: IAutoMovieConstructionNode = leaf(hostFace);
    for (const tooth of mouth.teeth) {
      if (tooth.jaw !== jaw) continue;
      const partFace: string = `mouth.tooth.${tooth.name}`;
      const toothPart: IAutoMovieViewPart | undefined = sources.get(partFace);
      if (toothPart !== undefined) jawSources.set(partFace, toothPart);
      const breadth: number = (tooth.crown.width - tooth.crown.neck) / 8;
      host = AutoMovieHumanRootMerge.merge({
        name: `collar.${tooth.name}`, host, hostFace, part: leaf(partFace), partFace,
        chords: [breadth, breadth, breadth, breadth],
        scale: 1, along: false, mirrored: false,
        columns: options?.collarColumns ?? sources.get(partFace)!.samples,
        rows: options?.collarRows ?? 4,
      });
    }
    const { mesh, diagnostics }: IAutoMovieConstructionRealization.IRealization =
      realize(`mouth.arch.${jaw}`, host, jawSources);
    const enamel: IHumanMouthPiece = {
      name: `mouth.teeth.${jaw}`,
      positions: [],
      indices: [],
      diagnostics: [],
    };
    const gum: IHumanMouthPiece = {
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
      const piece: IHumanMouthPiece = isEnamel ? enamel : gum;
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
  let pieces: IHumanMouthPiece[] | undefined;
  function assemble(): IHumanMouthPiece[] {
    if (pieces) return pieces;
    const [top, maxilla]: [IHumanMouthPiece, IHumanMouthPiece] = arch("upper");
    const [bottom, mandible]: [IHumanMouthPiece, IHumanMouthPiece] = arch(
      "lower",
    );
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
    pieces = [top, bottom, maxilla, mandible, {
      name,
      positions: tongue.mesh.positions,
      indices: tongue.mesh.indices,
      diagnostics: tongue.diagnostics.map(
        ({ node, contract, detail }: IAutoMovieConstructionDiagnostic): string =>
          `${node} (${contract}): ${detail}`,
      ),
    }];
    return pieces;
  }
  return { arch, assemble };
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
