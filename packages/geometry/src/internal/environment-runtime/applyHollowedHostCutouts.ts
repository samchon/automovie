import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { materialSound } from "../physical-material/materialSound";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { cross, normalize, subtract } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IHollowedMatter } from "./IHollowedMatter";
import { environmentFrame } from "./environmentFrame";
import { environmentMaterial } from "./environmentMaterial";
import { environmentPatch } from "./environmentPatch";
import { environmentShape } from "./environmentShape";
import { groundShape } from "./groundShape";
import { routeLink } from "./routeLink";

const BOX_EPS: number = 1e-6;

/**
 * Apply compiled `#8838` hollowed matter to a terrain or solid mass host:
 *
 * 1. Cuts hollowing regions out of `mass` display & collision solids (exact 3D box
 *    residual decomposition) and punches declared `#8828` mouth openings out of
 *    `terrain` ground patches, collisions, and display faces.
 * 2. Publishes each hollowing region's floor layer as walkable patches & ground
 *    collisions on the host space so stacked floors resolve at the same `(x, z)`.
 * 3. Emits interior hollowed floor, wall, and ceiling mesh drawings (including
 *    independent floor vs wall roughness displacement).
 * 4. Emits mouth portals and bidirectional traversable links connecting the host
 *    exterior to each hollowed gallery.
 */
export function applyHollowedHostCutouts(props: {
  readonly hostEntryId: string;
  readonly hostKind: "terrain" | "mass";
  readonly hostSpaceId: string;
  readonly hostBounds: IAutoMovieWorldBounds;
  readonly hostFinish: IAutoMovieEnvironmentFinish;
  readonly regions: readonly IEnvironmentRegionRecord[];
  readonly hollowed: IHollowedMatter;
  readonly mouthOpenings: readonly {
    readonly id: string;
    readonly spaceId: string;
    readonly frame: IAutoMovieRigidTransform;
    readonly width: number;
    readonly height: number;
    readonly passage: boolean;
    readonly outline?: readonly IAutoMovieVector2[];
  }[];
  readonly state: IEnvironmentState;
  readonly spaces: IAutoMovieEnvironment.ISpace[];
  readonly digest: (value: unknown) => string;
}): void {
  const {
    hostEntryId,
    hostKind,
    hostSpaceId,
    hostBounds,
    hostFinish,
    regions,
    hollowed,
    mouthOpenings,
    state,
    spaces,
    digest,
  } = props;

  // 1. Cut host display and collision geometry.
  if (hostKind === "mass" && regions.length > 0) {
    const facadeId: string = `${hostSpaceId}/facade`;
    const residualBoxes: IAutoMovieWorldBounds[] = subtractBoxes(
      hostBounds,
      regions.map((r) => r.bounds),
    );

    // Replace uncut facade collisions and sweep obstacles with residual solid boxes.
    for (let i: number = state.collisions.length - 1; i >= 0; --i) {
      if (state.collisions[i]!.entryId === facadeId) {
        state.collisions.splice(i, 1);
      }
    }
    for (let i: number = state.sweeps.obstacles.length - 1; i >= 0; --i) {
      if (state.sweeps.obstacles[i]!.node === facadeId) {
        state.sweeps.obstacles.splice(i, 1);
      }
    }
    for (let i: number = state.drawings.length - 1; i >= 0; --i) {
      if (state.drawings[i]!.placement === facadeId) {
        state.drawings.splice(i, 1);
      }
    }

    const parts: IAutoMovieModelPart[] = [];
    const identityFrame: IAutoMovieRigidTransform = environmentFrame();
    for (let i: number = 0; i < residualBoxes.length; ++i) {
      const box = residualBoxes[i]!;
      const width: number = box.max.x - box.min.x;
      const height: number = box.max.y - box.min.y;
      const depth: number = box.max.z - box.min.z;
      const center: IAutoMovieVector3 = {
        x: (box.min.x + box.max.x) * 0.5,
        y: (box.min.y + box.max.y) * 0.5,
        z: (box.min.z + box.max.z) * 0.5,
      };
      const partId: string = `cut-${i}`;
      const shape: IAutoMoviePhysicalShapeBox = {
        id: partId,
        material: facadeId,
        kind: "box",
        transform: environmentFrame(center),
        halfExtents: { x: width * 0.5, y: height * 0.5, z: depth * 0.5 },
      };
      parts.push({
        id: partId,
        name: partId,
        material: facadeId,
        geometry: {
          type: "primitive",
          shape: { type: "box", width, height, depth },
        },
        transform: of(center, identityFrame.rotation),
        attachedBone: null,
      });
      state.collisions.push(
        environmentShape(
          facadeId,
          partId,
          0,
          identityFrame,
          shape,
          true,
          hostFinish.material ?? null,
        ),
      );
      state.sweeps.obstacles.push({
        node: facadeId,
        bounds: box,
        box: shape,
      });
    }
    if (parts.length > 0) {
      const model: IAutoMovieModel = {
        id: facadeId,
        name: facadeId,
        origin: "generated",
        parts,
        materials: [environmentMaterial(facadeId, hostFinish)],
        acoustic: materialSound(hostFinish.material),
        asset: null,
        body: null,
      };
      state.drawings.push({ placement: facadeId, model });
    }
  } else if (hostKind === "terrain" && mouthOpenings.length > 0) {
    const mouthRings: IAutoMovieVector3[][] = mouthOpenings.map(mouthPlanRing);

    // Punch mouth holes into overlapping terrain ground patches & regenerate their ground collisions.
    for (let i: number = 0; i < state.patches.length; ++i) {
      const patch = state.patches[i]!;
      if (patch.support.spaceId !== hostSpaceId) continue;
      const pBounds = planBoundsXZ(patch.support.boundary);
      const touching: IAutoMovieVector3[][] = mouthRings.filter((ring) =>
        overlapsXZ(pBounds, planBoundsXZ(ring)),
      );
      if (touching.length === 0) continue;
      const updatedPatch: IEnvironmentState.IPatch = {
        ...patch,
        support: {
          ...patch.support,
          holes: [...patch.support.holes, ...touching],
        },
      };
      state.patches[i] = updatedPatch;
      const nextShape = groundShape(updatedPatch, digest);
      const colIdx: number = state.collisions.findIndex(
        (c) =>
          c.entryId === patch.support.entryId &&
          c.geometry.kind === "ground" &&
          c.geometry.spaceId === patch.support.spaceId &&
          c.geometry.surfaceId === patch.support.surfaceId,
      );
      if (colIdx >= 0) {
        state.collisions[colIdx] = nextShape;
      } else {
        state.collisions.push(nextShape);
      }
    }

    // Punch mouth holes out of terrain display face pieces.
    const terrainRec = state.terrain.find((t) => t.placement === hostSpaceId);
    if (terrainRec) {
      const cutRegions = mouthRings.map((ring) => ({
        outer: ring.map(({ x, z }) => ({ x, y: z })),
      }));
      for (const face of terrainRec.faces) {
        const nextPieces: IAutoMovieVector3[][] = [];
        for (const piece of face.pieces) {
          const pieceBounds = planBoundsXZ(piece);
          const hasTouch: boolean = mouthRings.some((r) =>
            overlapsXZ(pieceBounds, planBoundsXZ(r)),
          );
          if (!hasTouch) {
            nextPieces.push(piece);
            continue;
          }
          const diff = combinePlanarRegions(
            [{ outer: piece.map(({ x, z }) => ({ x, y: z })) }],
            cutRegions,
            "difference",
          );
          if (diff.value && diff.value.length > 0) {
            for (const reg of diff.value) {
              nextPieces.push(reg.outer.map(({ x, y }) => ({ x, y: 0, z: y })));
            }
          } else {
            nextPieces.push(piece);
          }
        }
        face.pieces = nextPieces;
      }
    }
  }

  // 2. Publish hollowed floor layers onto the host space for stacked-floor ground & collision queries.
  const addedHostSurfaces: string[] = [];
  const identityFrame: IAutoMovieRigidTransform = environmentFrame();
  for (let i: number = 0; i < hollowed.floorLayers.length; ++i) {
    const layer = hollowed.floorLayers[i]!;
    const region = regions.find((r) => r.spaceId === layer.spaceId);
    const floorPolys: readonly (readonly IAutoMovieVector3[])[] =
      region !== undefined
        ? regionFloorOutlines(region)
        : layer.triangles.map((t) => [t.a, t.b, t.c]);
    for (let fIdx: number = 0; fIdx < floorPolys.length; ++fIdx) {
      const poly = floorPolys[fIdx]!;
      if (poly.length < 3) continue;
      const surfaceId: string = `${layer.spaceId}/floor/${fIdx}`;
      const yAvg: number =
        poly.reduce((sum, p) => sum + p.y, 0) / poly.length;
      const patch: IEnvironmentState.IPatch = {
        ...environmentPatch(
          hostSpaceId,
          hostSpaceId,
          {
            id: surfaceId,
            kind: "floor",
            height: { kind: "constant", value: yAvg },
            polygon: [...poly],
            holes: [],
            material: hostFinish.material,
          },
          identityFrame,
          true,
          false,
        ),
        ...(region ? { headroom: Math.max(0.5, region.bounds.max.y - yAvg) } : {}),
      };
      state.patches.push(patch);
      state.collisions.push(groundShape(patch, digest));
      addedHostSurfaces.push(surfaceId);
    }
  }
  if (addedHostSurfaces.length > 0) {
    const hostSpaceIdx: number = spaces.findIndex((s) => s.id === hostSpaceId);
    if (hostSpaceIdx >= 0) {
      const existing = spaces[hostSpaceIdx]!;
      spaces[hostSpaceIdx] = {
        ...existing,
        surfaces: [...existing.surfaces, ...addedHostSurfaces],
      };
    } else {
      spaces.push({
        id: hostSpaceId,
        path: [hostEntryId],
        surfaces: addedHostSurfaces,
      });
    }
  }

  // 3. Emit hollowed interior floor, wall, and ceiling mesh drawings (carrying roughness displacement).
  const surfacesBySpace = new Map<string, IHollowedMatter.ISurface[]>();
  for (const s of hollowed.surfaces) {
    const bucket = surfacesBySpace.get(s.spaceId);
    if (bucket) bucket.push(s);
    else surfacesBySpace.set(s.spaceId, [s]);
  }
  for (const layer of hollowed.floorLayers) {
    const region = regions.find((r) => r.spaceId === layer.spaceId);
    const regionSurfaces = surfacesBySpace.get(layer.spaceId) ?? [];
    const wallTris: IHollowedMatter.ITriangle[] = [];
    for (const s of regionSurfaces) wallTris.push(...s.triangles);
    const parts: IAutoMovieModelPart[] = [];
    const matId: string = `${hostSpaceId}/hollow/${region?.path.join("/") ?? layer.spaceId}`;
    if (layer.triangles.length > 0) {
      parts.push(trianglesToPart("floor", matId, layer.triangles));
    }
    if (wallTris.length > 0) {
      parts.push(trianglesToPart("walls", matId, wallTris));
    }
    if (parts.length > 0) {
      const model: IAutoMovieModel = {
        id: matId,
        name: matId,
        origin: "generated",
        parts,
        materials: [environmentMaterial(matId, hostFinish)],
        acoustic: materialSound(hostFinish.material),
        asset: null,
        body: null,
      };
      state.drawings.push({ placement: matId, model });
    }
  }

  // 4. Publish mouth traversal portals and bidirectional route links connecting host <-> gallery.
  const portalById = new Map<string, IAutoMovieEnvironmentRouteGraph.IPortal>(
    state.portals.map((p) => [p.id, p]),
  );
  for (const op of mouthOpenings) {
    if (!op.passage) continue;
    const hostPortalId: string = `${hostSpaceId}/mouths/${op.id}`;
    const regionPortalId: string = `${op.spaceId}/mouths/${op.id}`;
    let hostPortal = portalById.get(hostPortalId);
    if (!hostPortal) {
      hostPortal = {
        id: hostPortalId,
        spaceId: hostSpaceId,
        kind: "opening",
        frame: op.frame,
        width: op.width,
        height: op.height,
      };
      state.portals.push(hostPortal);
      portalById.set(hostPortalId, hostPortal);
    }
    let regionPortal = portalById.get(regionPortalId);
    if (!regionPortal) {
      regionPortal = {
        id: regionPortalId,
        spaceId: op.spaceId,
        kind: "opening",
        frame: op.frame,
        width: op.width,
        height: op.height,
      };
      state.portals.push(regionPortal);
      portalById.set(regionPortalId, regionPortal);
    }
    const region = regions.find((r) => r.spaceId === op.spaceId);
    const regionCenter: IAutoMovieVector3 = region
      ? {
          x: (region.bounds.min.x + region.bounds.max.x) * 0.5,
          y: region.bounds.min.y,
          z: (region.bounds.min.z + region.bounds.max.z) * 0.5,
        }
      : op.frame.position;
    const stepEnd: IAutoMovieVector3 =
      regionCenter.x === op.frame.position.x &&
      regionCenter.y === op.frame.position.y &&
      regionCenter.z === op.frame.position.z
        ? { x: op.frame.position.x + 0.1, y: op.frame.position.y, z: op.frame.position.z }
        : regionCenter;
    routeLink(
      state,
      `${hostSpaceId}/mouth/${op.id}`,
      hostPortal,
      regionPortal,
      [
        {
          kind: Math.abs(stepEnd.y - op.frame.position.y) <= BOX_EPS ? "level" : "grade",
          width: op.width,
          height: op.height,
          availableStart: null,
          points: [op.frame.position, stepEnd],
          spaceId: op.spaceId,
          surfaceId: null,
        },
      ],
      "both",
      null,
    );
  }
}

function subtractBoxes(
  host: IAutoMovieWorldBounds,
  cuts: readonly IAutoMovieWorldBounds[],
): IAutoMovieWorldBounds[] {
  let current: IAutoMovieWorldBounds[] = [host];
  for (const cut of cuts) {
    const next: IAutoMovieWorldBounds[] = [];
    for (const box of current) {
      if (
        box.max.x <= cut.min.x + BOX_EPS ||
        box.min.x >= cut.max.x - BOX_EPS ||
        box.max.y <= cut.min.y + BOX_EPS ||
        box.min.y >= cut.max.y - BOX_EPS ||
        box.max.z <= cut.min.z + BOX_EPS ||
        box.min.z >= cut.max.z - BOX_EPS
      ) {
        next.push(box);
        continue;
      }
      const ix0: number = Math.max(box.min.x, cut.min.x);
      const ix1: number = Math.min(box.max.x, cut.max.x);
      const iy0: number = Math.max(box.min.y, cut.min.y);
      const iy1: number = Math.min(box.max.y, cut.max.y);
      const iz0: number = Math.max(box.min.z, cut.min.z);
      const iz1: number = Math.min(box.max.z, cut.max.z);

      if (ix0 - box.min.x > BOX_EPS) {
        next.push({ min: { x: box.min.x, y: box.min.y, z: box.min.z }, max: { x: ix0, y: box.max.y, z: box.max.z } });
      }
      if (box.max.x - ix1 > BOX_EPS) {
        next.push({ min: { x: ix1, y: box.min.y, z: box.min.z }, max: { x: box.max.x, y: box.max.y, z: box.max.z } });
      }
      if (iy0 - box.min.y > BOX_EPS) {
        next.push({ min: { x: ix0, y: box.min.y, z: box.min.z }, max: { x: ix1, y: iy0, z: box.max.z } });
      }
      if (box.max.y - iy1 > BOX_EPS) {
        next.push({ min: { x: ix0, y: iy1, z: box.min.z }, max: { x: ix1, y: box.max.y, z: box.max.z } });
      }
      if (iz0 - box.min.z > BOX_EPS) {
        next.push({ min: { x: ix0, y: iy0, z: box.min.z }, max: { x: ix1, y: iy1, z: iz0 } });
      }
      if (box.max.z - iz1 > BOX_EPS) {
        next.push({ min: { x: ix0, y: iy0, z: iz1 }, max: { x: ix1, y: iy1, z: box.max.z } });
      }
    }
    current = next;
  }
  return current;
}

function mouthPlanRing(op: {
  readonly frame: IAutoMovieRigidTransform;
  readonly width: number;
  readonly height: number;
  readonly outline?: readonly IAutoMovieVector2[];
}): IAutoMovieVector3[] {
  const toWorld = preparePoint(op.frame);
  if (op.outline && op.outline.length >= 3) {
    const projected = op.outline.map((p) => toWorld({ x: p.x, y: p.y, z: 0 }));
    const b = planBoundsXZ(projected);
    if (b.maxX - b.minX > BOX_EPS && b.maxZ - b.minZ > BOX_EPS) {
      return projected;
    }
  }
  const hw: number = Math.max(op.width * 0.5, 0.25);
  const hd: number = Math.max(op.height * 0.5, hw);
  const c = op.frame.position;
  return [
    { x: c.x - hw, y: c.y, z: c.z - hd },
    { x: c.x + hw, y: c.y, z: c.z - hd },
    { x: c.x + hw, y: c.y, z: c.z + hd },
    { x: c.x - hw, y: c.y, z: c.z + hd },
  ];
}

function planBoundsXZ(points: readonly IAutoMovieVector3[]): {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
} {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  return { minX, maxX, minZ, maxZ };
}

function overlapsXZ(
  a: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number },
  b: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number },
): boolean {
  return (
    a.maxX > b.minX + BOX_EPS &&
    a.minX < b.maxX - BOX_EPS &&
    a.maxZ > b.minZ + BOX_EPS &&
    a.minZ < b.maxZ - BOX_EPS
  );
}

function regionFloorOutlines(
  region: IEnvironmentRegionRecord,
): (readonly IAutoMovieVector3[])[] {
  const floors = region.faces
    .filter((f) => f.kind === "floor")
    .map((f) => f.outline);
  if (floors.length > 0) return floors;
  return region.faces
    .filter((f) => f.normal.y > 0.5)
    .map((f) => f.outline);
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
