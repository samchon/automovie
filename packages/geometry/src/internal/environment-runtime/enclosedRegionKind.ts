import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { collectRegionHosts } from "./collectRegionHosts";
import { cutHostOpening } from "./cutHostOpening";
import { environmentFrame } from "./environmentFrame";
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
