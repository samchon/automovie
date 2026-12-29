import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IEnclosedRegionInput } from "./IEnclosedRegionInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";
import { environmentPatch } from "./environmentPatch";

/**
 * Environment content kind for standalone enclosed or partially open regions (#8812),
 * registered via the open environment kind mechanism (#8827).
 *
 * Writes only existing layout products: anchors, spaces, walkable floor patches,
 * room faces (`state.rooms`) and region records (`state.regions`).
 */
export const enclosedRegionKind: IEnvironmentKind<
  IEnclosedRegionInput & { readonly type: string }
> = {
  lay: (builder, id, body, { frame }) => {
    const { state, qualify, space } = builder;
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
    };
  },
};
