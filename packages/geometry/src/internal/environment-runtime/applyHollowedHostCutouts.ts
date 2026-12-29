import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentFinish,
  IAutoMovieModelPart,
  IAutoMoviePlanarRegion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull";
import { materialSound } from "../physical-material/materialSound";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { prepareLocalPoint, preparePoint } from "../rigid-transforms/rigidTransform";
import { cross, normalize, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IHollowedMatter } from "./IHollowedMatter";
import { environmentFrame } from "./environmentFrame";
import { environmentMaterial } from "./environmentMaterial";
import { hostPrisms } from "./hostPrisms";
import { sweepCells } from "./sweepCells";

/** Carry the original floor rules and finishes onto the host. Draw each region once. */
export function applyHollowedHostCutouts(
  builder: IEnvironmentBuilder, host: string | null, regions: readonly IEnvironmentRegionRecord[],
  hollowed: IHollowedMatter, specs: ReadonlyMap<string, IAutoMovieEnvironmentEnclosed>,
  floors: ReadonlyMap<string, IEnvironmentState.IPatch[]>, drawn: Set<string>,
  cells: IAutoMovieVector3[][] | undefined,
  envelope?: { frame: IAutoMovieRigidTransform; plan: IAutoMoviePlanarRegion },
): IEnvironmentState.IPatch[] {
  const patches: IEnvironmentState.IPatch[] = [];
  const surfaces = new Map<string, IHollowedMatter.ISurface[]>();
  for (const surface of hollowed.surfaces) {
    let list = surfaces.get(surface.spaceId);
    if (!list) surfaces.set(surface.spaceId, list = []);
    list.push(surface);
  }
  for (const [index, region] of regions.entries()) {
    const { spaceId, planOuter, planHoles } = region;
    const spec = specs.get(spaceId);
    const first = cells?.length ?? 0;
    const base = spec?.extrude?.base ?? 0;
    const yRange = region.yRange ?? (spec?.extrude ? [base, base + spec.extrude.height] as const : undefined);
    if (cells && planOuter && yRange) {
      const world = preparePoint(region.frame);
      cells.push(...hostPrisms({ outer: planOuter, holes: planHoles }, ({ x, y }) =>
        [world({ x, y: yRange[0], z: y }), world({ x, y: yRange[1], z: y })]));
    }
    if (cells && spec?.sweep && region.faces.some((face) => face.id.includes("/sweep/")))
      cells.push(...sweepCells(spec.sweep, region.frame));
    if (host && cells && envelope) {
      // Convex cell projections preserve reentrant boundaries and pillars.
      // A host bounding box cannot tell which side of a notch they occupy.
      const local = prepareLocalPoint(envelope.frame);
      const project = prepareVertices("x", "z");
      for (let i = first; i < cells.length; ++i) {
        const outer = project(cells[i]!.map(local)).map(({ x, z }) => ({ x, y: z }));
        if (outer.length < 3) continue;
        const outside = combinePlanarRegions([{ outer }], [envelope.plan], "difference").value;
        if (!outside?.length) continue;
        builder.report(new EnvironmentFault(["hollows", spaceId],
          `Region "${spaceId}" breaks through the outline of "${builder.qualify([host])}"`));
        break;
      }
    }
    if (host !== null) {
      const owner = builder.qualify([host]);
      for (const patch of floors.get(spaceId) ?? []) {
        const support = patch.support;
        patches.push({ ...patch, support: { ...support, entryId: owner, spaceId: owner,
          surfaceId: builder.qualify([host, "hollow", ...region.path]) + support.surfaceId.slice(spaceId.length) } });
      }
    }
    if (!spec || drawn.has(spaceId)) continue;
    drawn.add(spaceId);
    const path = host === null ? region.path : [host, "hollow", ...region.path] as const;
    const id = builder.qualify(path);
    const parts: IAutoMovieModelPart[] = [];
    const finishes = new Map<IAutoMovieEnvironmentFinish, string>();
    const fallback = spec.sweep?.finish ?? spec.extrude?.wall ?? spec.extrude?.floor ?? { color: "#888888" };
    const add = (name: string, finish: IAutoMovieEnvironmentFinish, tris: readonly IHollowedMatter.ITriangle[]): void => {
      if (!tris.length) return;
      let material = finishes.get(finish);
      if (!material) finishes.set(finish, material = id + "/" + name);
      parts.push(trianglesToPart(name, material, tris));
    };
    const floor = spec.extrude?.floor ?? spec.sweep?.finish ?? fallback;
    add("floor", floor, hollowed.floorLayers[index]!.triangles);
    const sides = new Map(spec.sides?.map((side) => [side.edgeIndex, side.finish]));
    let walls = 0;
    for (const { face, triangles } of surfaces.get(spaceId) ?? []) {
      const edge = face.id.split("/walls/")[1]?.split("/")[0];
      const finish = face.kind === "ceiling" ? spec.extrude?.ceiling :
        edge === undefined ? undefined : sides.get(Number(edge));
      const name = face.kind === "ceiling" ? "ceiling" : walls++ === 0 ? "walls" : "walls/" + walls;
      add(name, finish ?? fallback, triangles);
    }
    if (parts.length) builder.built(path, environmentFrame(), {
      id, name: id, origin: "generated", parts,
      materials: [...finishes].map(([finish, key]) => environmentMaterial(key, finish)),
      acoustic: materialSound(floor.material), asset: null, body: null,
    }, []);
  }
  return patches;
}

function trianglesToPart(
  id: string,
  material: string,
  triangles: readonly IHollowedMatter.ITriangle[],
): IAutoMovieModelPart {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let vertexIndex: number = 0;
  for (const t of triangles) {
    const e1 = subtract(t.b, t.a);
    const e2 = subtract(t.c, t.a);
    const n = normalize(cross(e1, e2));
    for (const p of [t.a, t.b, t.c]) {
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
    }
    indices.push(vertexIndex, vertexIndex + 1, vertexIndex + 2);
    vertexIndex += 3;
  }
  return {
    id,
    name: id,
    material,
    geometry: {
      type: "mesh",
      mesh: {
        positions,
        normals,
        uvs: null,
        indices,
        skin: null,
      },
    },
    transform: null,
    attachedBone: null,
  };
}
