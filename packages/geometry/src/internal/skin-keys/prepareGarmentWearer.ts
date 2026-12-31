import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigDependency } from "../rig-pose/IRigDependency";
import { linkBones } from "../rig-pose/linkBones";
import { listTargetShares } from "../rig-pose/listTargetShares";
import { prepareSharedWeights } from "../rig-pose/prepareSharedWeights";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { ISolvedSkin } from "./ISolvedSkin";
import { addSkinScaleTargets } from "./addSkinScaleTargets";

type Bones = readonly IAutoMovieResolvedBone[];

/** Prepare one fit update for a posed wearer, shared by checks and drawing. */
export function prepareGarmentWearer(
  model: Pick<IAutoMovieModel, "parts" | "outputs">,
  skins: IModelSkins,
  { layers, wearer, update }: IAutoMovieGarmentStretchFit,
) {
  const { poser } = skins;
  if (!poser || !wearer || layers.length === 0) return undefined;
  const meshes: ReadonlyMap<string, IAutoMovieMesh> = new Map(
    model.parts.flatMap(({ id, geometry }) =>
      geometry.type === "mesh" && geometry.mesh.skin
        ? [[id, geometry.mesh] as const]
        : [],
    ),
  );
  const bare: IAutoMovieMesh | undefined = meshes.get(wearer.skin);
  if (!bare) return undefined;
  const links = poser.rig.links;
  const rest: Bones = skins.binding?.rest ?? linkBones(poser.rig, poser.rest.frames);
  const body = skins.skins.find(({ part }) => part === wearer.skin);
  const declared = body ? undefined : model.parts.find(({ id }) => id === wearer.skin);
  const scaled = declared && addSkinScaleTargets(declared, model.outputs ?? []).geometry;
  const mesh = body?.mesh ?? (scaled?.type === "mesh" ? scaled.mesh : bare);
  const targets = mesh.targets ?? [];
  const shares = !body?.weigh && targets.some(({ weight }) => !weight)
    ? listTargetShares(targets.map(({ name }) => name), poser.rig, model.outputs) : [];
  const weigh = body?.weigh ?? prepareSharedWeights(targets, poser.valueOf, shares);
  const wearing = prepareBareSkin(weigh, body, mesh, rest);
  const obstacles = wearer.obstacles.flatMap((id) => {
    const own: IAutoMovieMesh | undefined = meshes.get(id);
    return own
      ? [[id, prepareSkinMeshInto(own, rest), own.positions.length, own.skin!.joints] as const]
      : [];
  });
  return {
    poser, meshes, rest, body,
    dependencies(joints: readonly string[]): IRigDependency | undefined {
      const own = body ? body.depends : skins.binding?.dependencies?.(mesh, shares);
      if (!own) return undefined;
      const names = new Set(joints);
      for (const [, , , obstaclesOf] of obstacles)
        for (const joint of obstaclesOf) names.add(joint);
      const frames = new Set(own.links);
      for (let i = 0; i < links.length; ++i)
        if (names.has(links[i]!.id))
          for (let at = i; at >= 0; at = links[at]!.parent) frames.add(at);
      return { links: [...frames].sort((a, b) => a - b), coordinates: own.coordinates };
    },
    settle: (
      posed: IPosedRig,
      bones: Bones,
      draws: readonly Float32Array[],
      contacts: boolean,
      surface?: ISolvedSkin,
      weights?: readonly number[],
      work?: IAutoMovieWorkObserver,
    ): IAutoMovieGarmentStretchFit.IReport => {
      const length = mesh.positions.length;
      const release = work?.reserve(length * Float64Array.BYTES_PER_ELEMENT);
      const held: (() => void)[] | undefined = work && obstacles.length ? [] : undefined;
      try {
        const skin = wearing(posed, bones, surface, weights, work);
        const placed = new Map<string, Float64Array>();
        for (const [id, read, size] of obstacles) {
          if (work) {
            const bytes = size * Float64Array.BYTES_PER_ELEMENT;
            held!.push(work.reserve(bytes));
            work.debit("operations", size);
            work.debit("traversed", bytes);
          }
          placed.set(id, read(bones, new Float64Array(size)));
        }
        return update(skin, draws, contacts, placed, work);
      } finally {
        if (held) for (let i = held.length - 1; i >= 0; --i) held[i]!();
        release?.();
      }
    },
  };
}

/** Prepare the places of the bare skin with all that a pose does to it, as it is drawn. */
function prepareBareSkin(
  weigh: NonNullable<IModelSkin["weigh"]>,
  own: IModelSkin | undefined,
  mesh: IAutoMovieMesh,
  rest: Bones,
): (
  posed: IPosedRig,
  bones: Bones,
  solved?: ISolvedSkin,
  weights?: readonly number[],
  work?: IAutoMovieWorkObserver,
) => Float64Array {
  const place: ReturnType<typeof prepareSkinMeshInto> = prepareSkinMeshInto(
    mesh,
    rest,
  );
  return (posed, bones, solved, given, work) => {
    const weights = given ?? weigh(posed);
    const length = mesh.positions.length;
    const bytes = length * Float64Array.BYTES_PER_ELEMENT;
    let release: (() => void) | undefined;
    try {
      let offsets: Float64Array | undefined;
      if (own) {
        const { corrected, unit, vertices, shifts } = solved ?? own.solve(posed, weights, bones);
        if (work) {
          release = work.reserve(bytes);
          const moved = 3 * vertices.length;
          const reached = 3 * own.reach.length;
          work.debit("operations", reached + moved);
          work.debit("traversed", own.reach.byteLength + vertices.byteLength +
            reached * (Float32Array.BYTES_PER_ELEMENT + Float64Array.BYTES_PER_ELEMENT) +
            moved * 3 * Float64Array.BYTES_PER_ELEMENT);
        }
        offsets = new Float64Array(length);
        for (const [index, vertex] of own.reach.entries())
          for (let axis = 0; axis < 3; ++axis)
            offsets[3 * vertex + axis] = unit * corrected[3 * index + axis]!;
        for (const [index, vertex] of vertices.entries())
          for (let axis = 0; axis < 3; ++axis)
            offsets[3 * vertex + axis]! += shifts[3 * index + axis]!;
      }
      work?.debit("operations", length);
      work?.debit("traversed", offsets ? 2 * bytes : bytes);
      return place(bones, new Float64Array(length), weights, undefined, offsets);
    } finally {
      release?.();
    }
  };
}
