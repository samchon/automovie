import type {
  AutoMovieVector3Tuple,
  IAutoMovieGarmentStretchFit,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { nameGarmentPart } from "../garment-cut/nameGarmentPart";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigPoser } from "../rig-pose/IRigPoser";
import { linkBones } from "../rig-pose/linkBones";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import { prepareSkinNormalChange } from "../skinning/prepareSkinNormalChange";
import { resolveSmoothVertices } from "../skinning/resolveSmoothVertices";
import { restoreSkinOffset } from "../skinning/restoreSkinOffset";
import { withSkinMiss } from "../skinning/withSkinMiss";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";
import { cross } from "../vectors/tuple3/cross";
import { sub } from "../vectors/tuple3/sub";
import { unit } from "../vectors/tuple3/unit";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { ISolvedSkin } from "./ISolvedSkin";
import { prepareGarmentWearer } from "./prepareGarmentWearer";
import { prepareSolidGaps } from "./prepareSolidGaps";
import { roundSolvedSkin } from "./roundSolvedSkin";
import { solveSkinTracks } from "./solveSkinTracks";

/**
 * Add the garments on a model to its skins, so that each pose settles them on the skin.
 *
 * One pose settles all layers, since each lies on those beneath it. So they are one skin, whose
 * tracks are then shared out to the parts. A solid on a layer goes along as one piece with the
 * face of the cloth that is nearest to it at rest. A garment that the fit gives up stays as the
 * joints carry it, and its solids stay on it.
 *
 * Cloth that bends under a solid leaves it or cuts into it. Each pose measures by how much, and
 * `missed` names a solid where that passes the deviation of a drawn form.
 *
 * @param model The model of the wearer with a skinned part for each layer.
 * @param skins What `prepareModelSkins` gave for this model.
 * @param fit The garments on this wearer.
 * @returns The skins as they are where the model has no rig or does not draw the layers.
 */
export function dressModelSkins(
  model: Pick<IAutoMovieModel, "parts" | "outputs">,
  skins: IModelSkins,
  fit: IAutoMovieGarmentStretchFit,
): IModelSkins {
  const fitting = prepareGarmentWearer(model, skins, fit);
  if (!fitting) return skins;
  const { poser, meshes, rest, body, settle: fitLayers, dependencies } = fitting;
  const { layers } = fit;
  const cloths: readonly string[] = layers.map(({ name }) =>
    nameGarmentPart(name),
  );
  if (!cloths.every((id) => meshes.has(id))) return skins;

  const clothIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < cloths.length; ++i)
    if (!clothIndex.has(cloths[i]!)) clothIndex.set(cloths[i]!, i);
  const solids: readonly (readonly [string, number])[] = [...meshes.keys()].flatMap(
    (id) => {
      if (clothIndex.has(id)) return [];
      let layer: number = cloths.length;
      for (
        let slash: number = id.indexOf("/");
        slash >= 0;
        slash = id.indexOf("/", slash + 1)
      ) {
        const found: number | undefined = clothIndex.get(id.slice(0, slash));
        if (found !== undefined && found < layer) layer = found;
      }
      return layer < cloths.length ? [[id, layer] as const] : [];
    },
  );
  const ids: readonly string[] = [...cloths, ...solids.map(([id]) => id)];
  const joined: ReturnType<typeof joinMeshes> = joinMeshes(ids.map((id) => meshes.get(id)!));
  const { mesh, starts } = joined;
  const size: number = mesh.positions.length;
  const vertices: Int32Array = Int32Array.from(
    { length: size / 3 },
    (_, vertex) => vertex,
  );
  const riders: readonly Rider[] = prepareRiders(joined, cloths.length, solids);
  const place: ReturnType<typeof prepareSkinMeshInto> = prepareSkinMeshInto(
    mesh,
    rest,
  );
  let normals: ReturnType<typeof prepareSkinNormalChange> | undefined;
  let depends: IModelSkin["depends"];

  const skin: IModelSkin = {
    part: ids[0]!,
    mesh,
    rest,
    reach: new Int32Array(0),
    fitted: null,
    reads: listCarried(poser, mesh.skin!),
    get depends(): IModelSkin["depends"] {
      depends ??= dependencies(mesh.skin!.joints);
      return depends;
    },
    signals: body?.signals,
    solve: (posed, _, bones = linkBones(poser.rig, posed.frames)) =>
      settle(posed, bones, hang(bones)),
    draw: (posed) => {
      const bones = linkBones(poser.rig, posed.frames);
      const cloth: IHungCloth = hang(bones);
      return light(cloth, settle(posed, bones, cloth));
    },
    shade: (posed, solved, bones = linkBones(poser.rig, posed.frames)) =>
      roundSolvedSkin(light(hang(bones), solved)),
    split,
  };
  return {
    ...skins,
    skins: [...skins.skins, skin],
    solve: (posed) => {
      const bones = linkBones(poser.rig, posed.frames);
      let surface: ISolvedSkin | undefined;
      let weights: readonly number[] | undefined;
      const tracks = solveSkinTracks(skins.skins, posed, (one, solved, resolved) => {
        if (one !== body) return;
        surface = solved;
        weights = resolved;
      }, bones);
      const cloth: IHungCloth = hang(bones);
      const lit = roundSolvedSkin(light(cloth, settle(posed, bones, cloth, surface, weights)));
      return [
        ...tracks,
        ...split({ part: skin.part, reach: skin.reach, keys: [{ second: 0, surface: lit }] }),
      ];
    },
  };

  /** Blend the garments once, for the fit, the way back to rest and the light. */
  function hang(bones: Bones): IHungCloth {
    const blends: Float64Array = new Float64Array(3 * size);
    const hung: Float64Array = place(
      bones,
      new Float64Array(size),
      undefined,
      undefined,
      undefined,
      blends,
    );
    return { hung, blends };
  }

  function settle(
    posed: IPosedRig,
    bones: Bones,
    { hung, blends }: IHungCloth,
    surface?: ISolvedSkin,
    weights?: readonly number[],
  ): ISolvedSkin {
    // A layer that the fit does not write keeps the place to which the joints carry it.
    const draws: readonly Float32Array[] = cloths.map((_, layer) =>
      Float32Array.from(hung.subarray(starts[layer], starts[layer + 1])),
    );
    const report: IAutoMovieGarmentStretchFit.IReport =
      fitLayers(posed, bones, draws, false, surface, weights);
    const settled: Float64Array = hung.slice();
    for (const [layer, draw] of draws.entries())
      settled.set(draw, starts[layer]);
    const gaps: readonly number[] = riders.map((ride) => ride(settled));
    const shifts: Float64Array = new Float64Array(size);
    let short: number = 0;
    for (let at: number = 0; at < size; at += 3)
      short = Math.max(short, restoreSkinOffset(blends, 3 * at, settled[at]! - hung[at]!, settled[at + 1]! - hung[at + 1]!,
        settled[at + 2]! - hung[at + 2]!, shifts, at));
    const faults: readonly string[] = [
      ...report.findings ?? [],
      ...report.regions.filter(({ success }) => !success).map((
        { name, reason, uncovered, unresolved },
      ) =>
        reason ?? `${name}: ${uncovered} square metres are bare and ${unresolved} are not resolved.`),
      ...gaps.flatMap((gap, index) => gap > DRAWN_DEVIATION
        ? [`${solids[index]![0]}: its distance from the cloth beneath changes by ${(1000 * gap).toFixed(1)} mm.`]
        : []),
    ];
    const missed = withSkinMiss(
      faults.length ? { load: 0, stretched: false, leaned: false, flat: 0, faults } : undefined,
      { short },
    );
    return {
      corrected: new Float32Array(0),
      unit: 0,
      shading: new Float32Array(0),
      offsets: null,
      regions: 0,
      vertices,
      shifts,
      shaded: new Int32Array(0),
      turns: new Float32Array(0),
      ...(missed && { missed }),
    };
  }

  function light({ hung, blends }: IHungCloth, solved: ISolvedSkin): ISolvedSkin {
    // The blend is affine in the rest place, so its matrix carries a shift to where it is drawn.
    const { shifts }: ISolvedSkin = solved;
    const drawn: Float64Array = hung.slice();
    for (let at: number = 0; at < size; at += 3)
      for (let row: number = 0; row < 3; ++row) {
        const m: number = 3 * at + 3 * row;
        drawn[at + row] = drawn[at + row]! + blends[m]! * shifts[at]! +
          blends[m + 1]! * shifts[at + 1]! + blends[m + 2]! * shifts[at + 2]!;
      }
    const turns: Float64Array = new Float64Array(size);
    const dulled: number =
      (normals ??= prepareSkinNormalChange(mesh, vertices, resolveSmoothVertices(mesh)))
        .write(hung, drawn, blends, turns);
    const missed = withSkinMiss(solved.missed, { dulled });
    return { ...solved, shaded: vertices, turns: Float32Array.from(turns), ...(missed && { missed }) };
  }

  function split(
    { keys }: IAutoMovieSkinTrack,
  ): readonly IAutoMovieSkinTrack[] {
    return ids.map((part, index) => {
      const [from, to] = [starts[index]!, starts[index + 1]!];
      const own: Int32Array = vertices.slice(0, (to - from) / 3);
      return {
        part,
        reach: new Int32Array(0),
        keys: keys.map((
          { surface: { missed, ...surface }, ...timing },
        ): IAutoMovieSkinTrack.IKey => ({
          ...timing,
          surface: {
            ...surface, vertices: own, shifts: surface.shifts.slice(from, to), shaded: own, turns: surface.turns.slice(from, to),
            // The fit and the way back to rest speak of all layers at once.
            ...(index === 0 && missed && { missed }),
          },
        })),
      };
    });
  }
}

type Bones = readonly IAutoMovieResolvedBone[];

/** The joined garments where the joints alone carry them in one pose. */
interface IHungCloth {
  /** The place of each vertex. */
  readonly hung: Float64Array;

  /** The matrix of the blend of each vertex, nine entries row by row. */
  readonly blends: Float64Array;
}

/**
 * Join meshes that hang on one skin and so blend by its method.
 *
 * The offsets into the position and index buffers advance independently. Hanging widens the
 * rows of each mesh by itself, so all rows are laid to the widest and name one joint list.
 * What a single mesh states by its own joint or vertex numbers does not carry over.
 */
function joinMeshes(meshes: readonly IAutoMovieMesh[]): {
  readonly starts: readonly number[];
  readonly corners: readonly number[];
  readonly mesh: Omit<IAutoMovieMesh, "indices"> & { readonly indices: number[] };
} {
  const starts: number[] = [0];
  const corners: number[] = [0];
  const indices: number[] = [];
  const joints: Map<string, number> = new Map();
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const influences: number = meshes.reduce(
    (widest, { skin }) => Math.max(widest, skin!.influences ?? 4),
    0,
  );
  const method: NonNullable<IAutoMovieMeshSkin["method"]> = meshes[0]!.skin!.method ?? "linear";
  for (const mesh of meshes) {
    const own: IAutoMovieMeshSkin = mesh.skin!;
    if (own.binds || own.correctives || own.strain || (own.method ?? "linear") !== method)
      throw new Error("The garments on one wearer hang on its links by one blend, without binds, a strain or correctives of their own.");
    const stride: number = own.influences ?? 4;
    const numbers: readonly number[] = own.joints.map((name) => {
      if (!joints.has(name)) joints.set(name, joints.size);
      return joints.get(name)!;
    });
    for (let row: number = 0; row < own.weights.length; row += stride)
      for (let slot: number = 0; slot < influences; ++slot) {
        boneIndices.push(slot < stride ? numbers[own.boneIndices[row + slot]!]! : 0);
        weights.push(slot < stride ? own.weights[row + slot]! : 0);
      }
  }
  for (const mesh of meshes) {
    const start: number = starts[starts.length - 1]!;
    // Validation ensures each triangle belongs entirely to this mesh.
    const own: ReturnType<typeof triangleIndicesOf> = triangleIndicesOf(mesh, "garment");
    for (const vertex of own) indices.push(vertex + start / 3);
    starts.push(start + mesh.positions.length);
    corners.push(indices.length);
  }
  return {
    starts,
    corners,
    mesh: {
      positions: meshes.flatMap(({ positions }) => Array.from(positions)),
      normals: meshes.every(({ normals }) => normals)
        ? meshes.flatMap(({ normals }) => Array.from(normals!))
        : null,
      uvs: null,
      indices,
      skin: {
        method,
        influences,
        joints: [...joints.keys()],
        boneIndices,
        weights,
      },
    },
  };
}


/**
 * Moves one solid with the cloth that has settled, and answers the greatest change in metres of
 * the distance between it and the cloth beneath.
 */
type Rider = (settled: Float64Array) => number;

/**
 * Bind in model order. The solids of a layer share one search.
 *
 * @reference [MeshLab LocalRedetailSampler](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_sampling/filter_sampling.cpp#L165-L188)
 *   shares the target surface index across samples.
 */
function prepareRiders(
  { mesh, starts, corners }: ReturnType<typeof joinMeshes>,
  layers: number,
  solids: readonly (readonly [string, number])[],
): readonly Rider[] {
  const searches = new Map<number, {
    readonly faces: readonly number[];
    readonly nearest: ReturnType<typeof prepareNearestSurfaceSearch>;
    readonly gapsOf: ReturnType<typeof prepareSolidGaps>;
  }>();
  return solids.map(([, layer], index) => {
    let search = searches.get(layer);
    if (!search) {
      const faces: number[] = mesh.indices.slice(corners[layer], corners[layer + 1]);
      const tree: ReturnType<typeof buildRayHierarchy> = buildRayHierarchy(mesh.positions, faces);
      const nearest: ReturnType<typeof prepareNearestSurfaceSearch> = prepareNearestSurfaceSearch(tree);
      const gapsOf: ReturnType<typeof prepareSolidGaps> =
        prepareSolidGaps(mesh.positions, faces, nearest);
      searches.set(layer, search = { faces, nearest, gapsOf });
    }
    return prepareRider(
      mesh.positions, search.faces, search.nearest,
      [starts[layers + index]!, starts[layers + index + 1]!],
      search.gapsOf(mesh.indices.slice(corners[layers + index], corners[layers + index + 1])),
    );
  });
}

/**
 * Fasten the solid to the cloth face nearest to it at rest, and keep its places in the frame of
 * that face. So its distance from the face is the same in every pose, also where the joints
 * would blend the cloth and the solid unevenly.
 */
function prepareRider(
  positions: IAutoMovieMesh["positions"],
  faces: readonly number[],
  nearest: ReturnType<typeof prepareNearestSurfaceSearch>,
  [from, to]: readonly [number, number],
  measure: Rider,
): Rider {
  const middle: readonly number[] = [0, 1, 2].map((axis) => {
    let sum: number = 0;
    for (let at: number = from + axis; at < to; at += 3) sum += positions[at]!;
    return (3 * sum) / (to - from);
  });
  const { triangle, weights } = nearest(middle)!;
  const corners: readonly number[] = faces.slice(
    3 * triangle,
    3 * triangle + 3,
  );
  const shares: readonly number[] = Array.from(weights);
  const home: IFace | null = faceAt(positions, corners, shares);
  // A face without area shows no way, and the joints carry the solid.
  if (!home) return measure;
  const local: Float64Array = new Float64Array(to - from);
  for (let at: number = 0; at < local.length; at += 3) {
    const dx: number = positions[from + at]! - home.origin[0]!;
    const dy: number = positions[from + at + 1]! - home.origin[1]!;
    const dz: number = positions[from + at + 2]! - home.origin[2]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      const way: readonly number[] = home.axes[axis]!;
      local[at + axis] = way[0]! * dx + way[1]! * dy + way[2]! * dz;
    }
  }
  return (settled) => {
    const now: IFace | null = faceAt(settled, corners, shares);
    if (!now) return measure(settled);
    const [side, across, normal] = now.axes as readonly [readonly number[], readonly number[], readonly number[]];
    for (let at: number = 0; at < local.length; at += 3)
      for (let axis: number = 0; axis < 3; ++axis)
        settled[from + at + axis] = now.origin[axis]! +
          side[axis]! * local[at]! + across[axis]! * local[at + 1]! + normal[axis]! * local[at + 2]!;
    return measure(settled);
  };
}

/** A place on a face with the way of its first side, the way within it across that side, and its normal. */
interface IFace {
  readonly origin: readonly number[];
  readonly axes: readonly (readonly number[])[];
}

function placeAt(positions: ArrayLike<number>, vertex: number): AutoMovieVector3Tuple {
  return [positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!];
}

function faceAt(
  positions: ArrayLike<number>,
  corners: readonly number[],
  shares: readonly number[],
): IFace | null {
  const [a, b, c] = [
    placeAt(positions, corners[0]!),
    placeAt(positions, corners[1]!),
    placeAt(positions, corners[2]!),
  ];
  const side: AutoMovieVector3Tuple | null = unit(sub(b, a));
  const normal: AutoMovieVector3Tuple | null = side &&
    unit(cross(side, sub(c, a)));
  return side && normal && {
    origin: [0, 1, 2].map((axis) => shares[0]! * a[axis]! + shares[1]! * b[axis]! + shares[2]! * c[axis]!),
    axes: [side, cross(normal, side), normal],
  };
}

/** Numbers of the coordinates between the links that carry a skin. Those above all of them move it as one piece. */
function listCarried(
  { rig: { links, coordinates } }: IRigPoser,
  { joints, boneIndices, weights }: IAutoMovieMeshSkin,
): readonly number[] {
  const names: Set<string> = new Set();
  for (let slot: number = 0; slot < boneIndices.length; ++slot)
    if (weights[slot]! > 0) names.add(joints[boneIndices[slot]!]!);
  const visits: Int32Array = new Int32Array(links.length);
  let activeCount: number = 0;
  for (let link: number = 0; link < links.length; ++link) {
    if (!names.has(links[link]!.id)) continue;
    ++activeCount;
    for (let at: number = link; at >= 0; at = links[at]!.parent)
      visits[at] = visits[at]! + 1;
  }
  const result: number[] = [];
  for (let index: number = 0; index < coordinates.length; ++index) {
    const count: number = visits[coordinates[index]!.link] ?? 0;
    if (count > 0 && count < activeCount) result.push(index);
  }
  return result;
}
