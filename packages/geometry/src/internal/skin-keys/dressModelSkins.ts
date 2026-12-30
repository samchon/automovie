import type {
  AutoMovieVector3Tuple,
  IAutoMovieGarmentStretchFit,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import { nameGarmentPart } from "../garment-cut/nameGarmentPart";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigPoser } from "../rig-pose/IRigPoser";
import { linkBones } from "../rig-pose/linkBones";
import { prepareShapeWeights } from "../rig-pose/prepareShapeWeights";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import { prepareSkinNormals } from "../skinning/prepareSkinNormals";
import { restoreSkinOffset } from "../skinning/restoreSkinOffset";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";
import { cross } from "../vectors/tuple3/cross";
import { sub } from "../vectors/tuple3/sub";
import { unit } from "../vectors/tuple3/unit";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { ISolvedSkin } from "./ISolvedSkin";
import { addSkinScaleTargets } from "./addSkinScaleTargets";
import { roundSolvedSkin } from "./roundSolvedSkin";
import { solveSkinTracks } from "./solveSkinTracks";

/**
 * Add the garments on a model to its skins, so that each pose settles them on the skin.
 *
 * One pose settles all layers, since each lies on those beneath it. So they are one skin, whose
 * tracks are then shared out to the parts. A solid on a layer goes along with the face of the
 * cloth that is nearest to it. A garment that the fit gives up stays as the joints carry it.
 *
 * @param model The model of the wearer with a skinned part for each layer.
 * @param skins What `prepareModelSkins` gave for this model.
 * @param fit The garments on this wearer.
 * @returns The skins as they are where the model has no rig or does not draw the layers.
 */
export function dressModelSkins(
  model: Pick<IAutoMovieModel, "parts" | "outputs">,
  skins: IModelSkins,
  { layers, wearer, update }: IAutoMovieGarmentStretchFit,
): IModelSkins {
  const { poser } = skins;
  if (!poser || !wearer || layers.length === 0) return skins;
  const meshes: ReadonlyMap<string, IAutoMovieMesh> = new Map(
    model.parts.flatMap(({ id, geometry }) =>
      geometry.type === "mesh" && geometry.mesh.skin
        ? [[id, geometry.mesh] as const]
        : [],
    ),
  );
  const bare: IAutoMovieMesh | undefined = meshes.get(wearer.skin);
  const cloths: readonly string[] = layers.map(({ name }) =>
    nameGarmentPart(name),
  );
  if (!bare || !cloths.every((id) => meshes.has(id))) return skins;

  const rest: Bones = skins.binding?.rest ?? linkBones(poser.rig, poser.rest.frames);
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
  const body = skins.skins.find(({ part }) => part === wearer.skin);
  const declared = body ? undefined : model.parts.find(({ id }) => id === wearer.skin);
  const scaled = declared && addSkinScaleTargets(declared, model.outputs ?? []).geometry;
  const wearing = prepareBareSkin(
    poser, model.outputs, body, scaled?.type === "mesh" ? scaled.mesh : bare, rest,
  );
  const obstacles = wearer.obstacles.flatMap((id) => {
    const own: IAutoMovieMesh | undefined = meshes.get(id);
    return own
      ? [[id, prepareSkinMeshInto(own, rest), own.positions.length] as const]
      : [];
  });
  let normals: ReturnType<typeof prepareSkinNormals> | undefined;

  const skin: IModelSkin = {
    part: ids[0]!,
    mesh,
    rest,
    reach: new Int32Array(0),
    fitted: null,
    reads: listCarried(poser, mesh.skin!),
    solve: (posed, _, bones) => settle(posed, undefined, bones),
    draw: (posed) => {
      const bones = linkBones(poser.rig, posed.frames);
      return light(posed, settle(posed, undefined, bones), bones);
    },
    shade: (posed, solved, bones) => roundSolvedSkin(light(posed, solved, bones)),
    split,
  };
  return {
    ...skins,
    skins: [...skins.skins, skin],
    solve: (posed) => {
      const bones = linkBones(poser.rig, posed.frames);
      let surface: ISolvedSkin | undefined;
      let weights: readonly number[] | undefined;
      const tracks = body
        ? solveSkinTracks(skins.skins, posed, (one, solved, resolved) => {
            if (one !== body) return;
            surface = solved;
            weights = resolved;
          }, bones)
        : skins.solve(posed);
      const cloth = roundSolvedSkin(light(posed, settle(posed, surface, bones, weights), bones));
      return [
        ...tracks,
        ...split({ part: skin.part, reach: skin.reach, keys: [{ second: 0, surface: cloth }] }),
      ];
    },
  };

  function settle(
    posed: IPosedRig,
    surface?: ISolvedSkin,
    bones = linkBones(poser!.rig, posed.frames),
    weights?: readonly number[],
  ): ISolvedSkin {
    const blends: Float64Array = new Float64Array(3 * size);
    const hung: Float64Array = place(
      bones,
      new Float64Array(size),
      undefined,
      undefined,
      undefined,
      blends,
    );
    // A layer that the fit does not write keeps the place to which the joints carry it.
    const draws: readonly Float32Array[] = cloths.map((_, layer) =>
      Float32Array.from(hung.subarray(starts[layer], starts[layer + 1])),
    );
    const report: IAutoMovieGarmentStretchFit.IReport = update(
      wearing(posed, bones, surface, weights),
      draws,
      false,
      new Map(
        obstacles.map(([id, read, length]) => [
          id,
          read(bones, new Float64Array(length)),
        ]),
      ),
    );
    const settled: Float64Array = hung.slice();
    for (const [layer, draw] of draws.entries())
      settled.set(draw, starts[layer]);
    for (const ride of riders) ride(settled);
    const shifts: Float64Array = new Float64Array(size);
    for (let at: number = 0; at < size; at += 3)
      restoreSkinOffset(blends, 3 * at, settled[at]! - hung[at]!, settled[at + 1]! - hung[at + 1]!,
        settled[at + 2]! - hung[at + 2]!, shifts, at);
    const faults: readonly string[] = [
      ...report.findings ?? [],
      ...report.regions.filter(({ success }) => !success).map((
        { name, reason, uncovered, unresolved },
      ) =>
        reason ?? `${name}: ${uncovered} square metres are bare and ${unresolved} are not resolved.`),
    ];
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
      ...(faults.length && { missed: { load: 0, stretched: false, leaned: false, flat: 0, faults } }),
    };
  }

  function light({ frames }: IPosedRig, solved: ISolvedSkin, bones = linkBones(poser!.rig, frames)): ISolvedSkin {
    const turns: Float64Array = new Float64Array(size);
    (normals ??= prepareSkinNormals(mesh, vertices, rest))(
      bones,
      solved.shifts,
      turns,
    );
    return { ...solved, shaded: vertices, turns: Float32Array.from(turns) };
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
          { second, surface: { missed, ...surface } },
        ): IAutoMovieSkinTrack.IKey => ({
          second,
          surface: {
            ...surface, vertices: own, shifts: surface.shifts.slice(from, to), shaded: own, turns: surface.turns.slice(from, to),
            // The fit speaks of all layers at once.
            ...(index === 0 && missed && { missed }),
          },
        })),
      };
    });
  }
}

type Bones = readonly IAutoMovieResolvedBone[];

/** The offsets into the position and index buffers advance independently. */
function joinMeshes(meshes: readonly IAutoMovieMesh[]): {
  readonly starts: readonly number[];
  readonly corners: readonly number[];
  readonly mesh: Omit<IAutoMovieMesh, "indices"> & { readonly indices: number[] };
} {
  const starts: number[] = [0];
  const corners: number[] = [0];
  const indices: number[] = [];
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
        ...meshes[0]!.skin!,
        boneIndices: meshes.flatMap(({ skin }) => Array.from(skin!.boneIndices)),
        weights: meshes.flatMap(({ skin }) => Array.from(skin!.weights)),
      },
    },
  };
}

/** Prepare the places of the bare skin with all that a pose does to it, as it is drawn. */
function prepareBareSkin(
  poser: IRigPoser,
  outputs: IAutoMovieModel["outputs"],
  own: IModelSkin | undefined,
  drawn: IAutoMovieMesh,
  rest: Bones,
): (
  posed: IPosedRig,
  bones: Bones,
  solved?: ISolvedSkin,
  weights?: readonly number[],
) => Float64Array {
  const mesh: IAutoMovieMesh = own?.mesh ?? drawn;
  const weigh = own?.weigh ?? prepareShapeWeights(
    mesh.targets ?? [],
    poser,
    outputs,
  );
  const place: ReturnType<typeof prepareSkinMeshInto> = prepareSkinMeshInto(
    mesh,
    rest,
  );
  return (posed, bones, solved, weights = weigh(posed)) => {
    let offsets: Float64Array | undefined;
    if (own) {
      const { corrected, unit, vertices, shifts } = solved ?? own.solve(posed, weights, bones);
      offsets = new Float64Array(mesh.positions.length);
      for (const [index, vertex] of own.reach.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          offsets[3 * vertex +
          axis] = unit * corrected[3 * index +
          axis]!;
      for (const [index, vertex] of vertices.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          offsets[3 * vertex +
          axis]! += shifts[3 * index +
          axis]!;
    }
    return place(
      bones,
      new Float64Array(mesh.positions.length),
      weights,
      undefined,
      offsets,
    );
  };
}

type Rider = (settled: Float64Array) => void;

/**
 * Bind in model order. A layer needs a search only from its first solid
 * through its last, and a single query needs no tree partition.
 *
 * @reference [MeshLab LocalRedetailSampler](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_sampling/filter_sampling.cpp#L165-L188)
 *   shares the target surface index across samples.
 */
function prepareRiders(
  { mesh, starts, corners }: ReturnType<typeof joinMeshes>,
  layers: number,
  solids: readonly (readonly [string, number])[],
): readonly Rider[] {
  if (!solids.length) return [];
  const last: number[] = [];
  for (const [index, [, layer]] of solids.entries()) last[layer] = index;
  const searches = new Map<number, {
    readonly faces: readonly number[];
    readonly nearest: ReturnType<typeof prepareNearestSurfaceSearch>;
  }>();
  return solids.map(([, layer], index) => {
    const final: boolean = index === last[layer];
    let search = searches.get(layer);
    if (!search) {
      const faces: number[] = mesh.indices.slice(corners[layer], corners[layer + 1]);
      const tree: ReturnType<typeof buildRayHierarchy> = buildRayHierarchy(mesh.positions, faces, final);
      search = { faces, nearest: prepareNearestSurfaceSearch(tree) };
      if (!final) searches.set(layer, search);
    } else if (final) searches.delete(layer);
    return prepareRider(
      mesh.positions, search.faces, search.nearest,
      [starts[layers + index]!, starts[layers + index + 1]!],
    );
  });
}

/** Carry the solid by the nearest cloth face at rest, keeping only its frame coordinates. */
function prepareRider(
  positions: IAutoMovieMesh["positions"],
  faces: readonly number[],
  nearest: ReturnType<typeof prepareNearestSurfaceSearch>,
  [from, to]: readonly [number, number],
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
  // Precompute rest-pose local coordinates in the host face's orthonormal frame once.
  const restLocal: Float64Array | null = home
    ? new Float64Array(to - from)
    : null;
  if (home && restLocal) {
    const ox: number = home.origin[0]!;
    const oy: number = home.origin[1]!;
    const oz: number = home.origin[2]!;
    const a0x: number = home.axes[0]![0]!;
    const a0y: number = home.axes[0]![1]!;
    const a0z: number = home.axes[0]![2]!;
    const a1x: number = home.axes[1]![0]!;
    const a1y: number = home.axes[1]![1]!;
    const a1z: number = home.axes[1]![2]!;
    const a2x: number = home.axes[2]![0]!;
    const a2y: number = home.axes[2]![1]!;
    const a2z: number = home.axes[2]![2]!;
    for (let at: number = from, write: number = 0; at < to; at += 3, write += 3) {
      const dx: number = positions[at]! - ox;
      const dy: number = positions[at + 1]! - oy;
      const dz: number = positions[at + 2]! - oz;
      restLocal[write] = a0x * dx + a0y * dy + a0z * dz;
      restLocal[write + 1] = a1x * dx + a1y * dy + a1z * dz;
      restLocal[write + 2] = a2x * dx + a2y * dy + a2z * dz;
    }
  }
  return (settled) => {
    if (!restLocal) return;
    const now: IFace | null = faceAt(settled, corners, shares);
    // A face without area shows no way, and the joints carry the solid.
    if (!now) return;
    const ox: number = now.origin[0]!;
    const oy: number = now.origin[1]!;
    const oz: number = now.origin[2]!;
    const a0x: number = now.axes[0]![0]!;
    const a0y: number = now.axes[0]![1]!;
    const a0z: number = now.axes[0]![2]!;
    const a1x: number = now.axes[1]![0]!;
    const a1y: number = now.axes[1]![1]!;
    const a1z: number = now.axes[1]![2]!;
    const a2x: number = now.axes[2]![0]!;
    const a2y: number = now.axes[2]![1]!;
    const a2z: number = now.axes[2]![2]!;
    for (let at: number = from, read: number = 0; at < to; at += 3, read += 3) {
      const w0: number = restLocal[read]!;
      const w1: number = restLocal[read + 1]!;
      const w2: number = restLocal[read + 2]!;
      settled[at] = ox + a0x * w0 + a1x * w1 + a2x * w2;
      settled[at + 1] = oy + a0y * w0 + a1y * w1 + a2y * w2;
      settled[at + 2] = oz + a0z * w0 + a1z * w1 + a2z * w2;
    }
  };
}

/** A place on a face with the way of its first side, the way within it across that side, and its normal. */
interface IFace {
  readonly origin: readonly number[];
  readonly axes: readonly (readonly number[])[];
}

function faceAt(
  positions: ArrayLike<number>,
  corners: readonly number[],
  shares: readonly number[],
): IFace | null {
  const placeOf = (vertex: number): AutoMovieVector3Tuple => [
    positions[3 * vertex]!,
    positions[3 * vertex + 1]!,
    positions[3 * vertex + 2]!,
  ];
  const [a, b, c] = [
    placeOf(corners[0]!),
    placeOf(corners[1]!),
    placeOf(corners[2]!),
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
