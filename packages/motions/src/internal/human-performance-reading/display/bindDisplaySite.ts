import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulationSite,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Prop } from "../Prop";
import { worldPoint } from "../worldPoint";
import type { IPropDemand } from "./IPropDemand";
import type { ISiteReader } from "./ISiteReader";
import type { ISiteSample } from "./ISiteSample";
import { upward } from "./bind-display-site/upward";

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
  const narrow: IAutoMovieArticulationSite | undefined =
    prop.poseAt === undefined && prop.articulate !== undefined
      ? (prop.articulateSite ?? prop.articulate.site)
      : undefined;
  const selected: ReturnType<NonNullable<IAutoMovieArticulationSite["select"]>> | undefined =
    narrow?.select?.(id);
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
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
      site === undefined
        ? frame.rotation
        : AutoMovieCoreQuaternion.multiply(frame.rotation, site.frame.rotation),
    );
    return {
      frame: { position, rotation },
      geometry:
        site === undefined
          ? {
              type: "normal",
              point: position,
              normal: AutoMovieCoreQuaternion.rotateVector(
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
            rotation: AutoMovieCoreQuaternion.normalize(
              moved.rotation ?? frame.rotation,
            ),
          },
          geometry: {
            type: "normal",
            point: moved.point,
            normal: moved.normal,
          },
        };
      if (travel !== undefined && selected !== undefined) {
        const result: ReturnType<typeof selected> = selected(travel);
        if (result !== undefined) {
          const sample: ISiteSample = project(frame, result.value ?? undefined);
          if (!result.success)
            return { ...sample, diagnostics: [...result.errors, ...(result.warnings ?? [])] };
          return result.warnings === undefined ? sample : { ...sample, diagnostics: result.warnings };
        }
      } else if (travel !== undefined) {
        const site: IAutoMovieAffordance | undefined = narrow?.call(prop, id, travel);
        if (site !== undefined) return project(frame, site);
      }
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
