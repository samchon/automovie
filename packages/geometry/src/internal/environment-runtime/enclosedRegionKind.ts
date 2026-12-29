import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieModel,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { materialSound } from "../physical-material/materialSound";
import { cross, normalize, subtract } from "../vectors/vector3";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { collectRegionHosts } from "./collectRegionHosts";
import { cutHostOpening } from "./cutHostOpening";
import { environmentFrame } from "./environmentFrame";
import { environmentMaterial } from "./environmentMaterial";
import { environmentPatch } from "./environmentPatch";
import { prepareHostMatterIndex } from "./prepareHostMatterIndex";

/**
 * Environment content kind for standalone enclosed or partially open regions (#8812).
 *
 * Writes only existing layout products: anchors, spaces, walkable floor patches,
 * room faces (`state.rooms`), region records (`state.regions`) and host openings (#8828).
 */
export const enclosedRegionKind: IEnvironmentKind<IAutoMovieEnvironmentEnclosed> = {
  finishes: ({ extrude, sweep, sides = [], sites = [] }) => [
    ...(extrude?.floor ? [{ finish: extrude.floor, path: ["extrude", "floor"] }] : []),
    ...(extrude?.ceiling ? [{ finish: extrude.ceiling, path: ["extrude", "ceiling"] }] : []),
    ...(extrude?.wall ? [{ finish: extrude.wall, path: ["extrude", "wall"] }] : []),
    ...(sweep?.finish ? [{ finish: sweep.finish, path: ["sweep", "finish"] }] : []),
    ...sides.flatMap((side) =>
      side.finish ? [{ finish: side.finish, path: ["sides", side.id, "finish"] }] : [],
    ),
    ...sites.flatMap((site) =>
      site.finish ? [{ finish: site.finish, path: ["sites", site.id, "finish"] }] : [],
    ),
  ],
  models: ({ openings = [] }) =>
    openings.flatMap(({ id, fill }) =>
      fill.type === "model"
        ? [{
            model: fill.model,
            stands: {
              name: id,
              values: fill.values,
              open: fill.joints,
              path: ["openings", id, "fill"],
            },
          }]
        : [],
    ),
  lay: (builder, id, body, { frame }) => {
    const { state, qualify, space, report } = builder;
    const path = [id] as const;
    const spaceId: string = qualify(path);
    const owner: string = spaceId;

    const { record } = buildEnclosedRegion({
      spaceId,
      path,
      declarationIndex: 0,
      frame,
      spec: body,
    });

    const patches: IEnvironmentState.IPatch[] = [];
    if (body.extrude && record.planOuter) {
      const baseY: number = body.extrude.base ?? 0;
      const polygon: IAutoMovieVector3[] = record.planOuter.map((p) => ({
        x: p.x,
        y: baseY,
        z: p.y,
      }));
      const holes: IAutoMovieVector3[][] = (record.planHoles ?? []).map((h) =>
        h.map((p) => ({ x: p.x, y: baseY, z: p.y })),
      );
      patches.push({
        ...environmentPatch(
          owner,
          spaceId,
          {
            id: `${id}/floor`,
            kind: "floor",
            height: { kind: "constant", value: baseY },
            polygon,
            holes,
            material: body.extrude.floor?.material,
          },
          frame,
          true,
          false,
          undefined,
          builder.layerFrame,
        ),
        headroom: body.extrude.height,
      });
    }
    if (body.sweep) {
      // Swept regions (underground galleries or free-standing ducts) publish upward-facing
      // bottom strips as walkable floor patches in world coordinates (#8838).
      const identityFrame = environmentFrame();
      const floorFaces = record.faces.filter((f) => f.normal.y > 0.5 && f.outline.length >= 3);
      for (let i: number = 0; i < floorFaces.length; ++i) {
        const face = floorFaces[i]!;
        const yAvg: number =
          face.outline.reduce((sum, p) => sum + p.y, 0) / face.outline.length;
        patches.push({
          ...environmentPatch(
            owner,
            spaceId,
            {
              id: `${id}/sweep-floor/${i}`,
              kind: "floor",
              height: { kind: "constant", value: yAvg },
              polygon: [...face.outline],
              holes: [],
              material: body.sweep.finish?.material,
            },
            identityFrame,
            true,
            false,
            undefined,
            builder.layerFrame,
          ),
          headroom: Math.max(0.5, record.bounds.max.y - yAvg),
        });
      }
    }

    for (const site of body.sites ?? []) {
      const siteFrame = environmentFrame({
        x: site.outline.type === "rectangle"
          ? site.outline.x + site.outline.width * 0.5
          : 0,
        y: site.height ?? body.extrude?.base ?? 0,
        z: site.outline.type === "rectangle"
          ? site.outline.z + site.outline.depth * 0.5
          : 0,
      });
      builder.publish([id, "sites", site.id], siteFrame);
    }

    const bounds: IAutoMovieWorldBounds = record.bounds;
    const regionRecord: IEnvironmentRegionRecord = { ...record, bounds };

    return () => {
      space(spaceId, path, patches);
      state.rooms.push({ spaceId, faces: regionRecord.faces });
      if (body.sweep && regionRecord.faces.length > 0) {
        const positions: number[] = [];
        const normals: number[] = [];
        const indices: number[] = [];
        let vIdx: number = 0;
        for (const face of regionRecord.faces) {
          if (face.outline.length < 3) continue;
          const p0 = face.outline[0]!;
          for (let i: number = 1; i + 1 < face.outline.length; ++i) {
            const p1 = face.outline[i]!;
            const p2 = face.outline[i + 1]!;
            const n = normalize(cross(subtract(p1, p0), subtract(p2, p0)));
            for (const p of [p0, p1, p2]) {
              positions.push(p.x, p.y, p.z);
              normals.push(n.x, n.y, n.z);
            }
            indices.push(vIdx, vIdx + 1, vIdx + 2);
            vIdx += 3;
          }
        }
        if (indices.length > 0) {
          const finish = body.sweep.finish ?? { color: "#888888" };
          const model: IAutoMovieModel = {
            id: spaceId,
            name: spaceId,
            origin: "generated",
            parts: [{
              id: "shell",
              name: "shell",
              material: spaceId,
              geometry: {
                type: "mesh",
                mesh: { positions, normals, uvs: null, indices, skin: null },
              },
              transform: null,
              attachedBone: null,
            }],
            materials: [environmentMaterial(spaceId, finish)],
            acoustic: materialSound(finish.material),
            asset: null,
            body: null,
          };
          state.drawings.push({ placement: spaceId, model });
        }
      }
      if (state.regions) {
        state.regions.push({
          ...regionRecord,
          declarationIndex: state.regions.length,
        });
      }
      if (body.openings?.length) {
        const regionHosts = collectRegionHosts(regionRecord);
        const regionHostIndex = prepareHostMatterIndex(regionHosts);
        for (const opening of body.openings) {
          const res = cutHostOpening({
            builder,
            entryId: id,
            opening,
            hosts: regionHosts,
            hostIndex: regionHostIndex,
            basePath: ["entries", id, "content", "openings", opening.id],
          });
          for (const fault of res.faults) report(fault);
          if (res.applied && res.frame) {
            state.portals.push({
              id: `${spaceId}/openings/${opening.id}`,
              spaceId,
              kind: "opening",
              frame: res.frame,
              width: res.width,
              height: res.height,
            });
          }
        }
      }
    };
  },
};
