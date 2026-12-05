import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IPropDemand } from "./IPropDemand";
import type { ISiteReader } from "./ISiteReader";
import type { ISiteSample } from "./ISiteSample";
import type { Prop } from "../Prop";
import { worldPoint } from "../worldPoint";

/** Bind a named prop site once and return its ordinal, or -1 for a missing site. */
export function bindDisplaySite(demand: IPropDemand, id: string): number {
  const known: number = demand.siteIds.indexOf(id);
  if (known >= 0) return known;
  const { prop }: Prop = demand.state;
  const point = prop.points[id];
  const declared: IAutoMovieVector3 | undefined = point?.point;
  const index: number =
    prop.affordances?.findIndex((site) => site.id === id) ?? -1;
  const rest: IAutoMovieAffordance | undefined = prop.affordances?.[index];
  if (rest === undefined && declared === undefined) return -1;
  if (rest === undefined && prop.poseAt !== undefined) return -1;
  const placed = prop.point?.(id);
  const narrow =
    prop.poseAt === undefined && prop.articulate !== undefined
      ? (prop.articulateSite ?? prop.articulate.site)
      : undefined;
  const dynamic: boolean =
    index >= 0 && (prop.poseAt !== undefined || prop.articulate !== undefined);
  function project(
    frame: IAutoMovieRigidTransform,
    site: IAutoMovieAffordance | undefined,
  ): ISiteSample {
    const position: IAutoMovieVector3 = worldPoint(
      frame,
      site === undefined ? declared! : site.frame.translation,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      site === undefined
        ? frame.rotation
        : AutoMovieEngineQuaternion.multiply(
            frame.rotation,
            site.frame.rotation,
          ),
    );
    return {
      frame: { position, rotation },
      geometry:
        site === undefined
          ? {
              type: "normal",
              point: position,
              normal: AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                point!.normal,
              ),
            }
          : {
              type: "frame",
              point: position,
              rotation,
              normal: upward(rotation),
            },
    };
  }
  const read: ISiteReader = {
    needsTravel: placed !== undefined || narrow !== undefined || dynamic,
    early(
      time: number,
      frame: IAutoMovieRigidTransform,
      travel: Readonly<Record<string, number>> | undefined,
    ): ISiteSample | undefined {
      const moved = placed?.(time, travel ?? {});
      if (moved !== undefined)
        return {
          frame: {
            position: moved.point,
            rotation: AutoMovieEngineQuaternion.normalize(
              moved.rotation ?? frame.rotation,
            ),
          },
          geometry: {
            type: "normal",
            point: moved.point,
            normal: moved.normal,
          },
        };
      const site: IAutoMovieAffordance | undefined =
        travel === undefined ? undefined : narrow?.call(prop, id, travel);
      if (site !== undefined) return project(frame, site);
      return dynamic && (prop.poseAt !== undefined || travel !== undefined)
        ? undefined
        : project(frame, rest);
    },
    material(frame, sites): ISiteSample {
      return project(frame, sites?.[index] ?? rest);
    },
  };
  const slot: number = demand.sites.length;
  demand.siteIds.push(id);
  demand.sites.push(read);
  return slot;
}

function upward(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
}
