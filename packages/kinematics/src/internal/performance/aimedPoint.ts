import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IAimedPoint } from "./IAimedPoint";
import { humanSite } from "./humanSite";

/**
 * Read a target as an end of a reach, undefined where the clock cannot place it.
 *
 * The clock knows the world, the props and the entered body of the performer. A
 * target that is stated from those alone is known as well. One that waits for a
 * solved limb, a partner or a prop's shape is not.
 */
export function aimedPoint(target: Context.IData<Target>): IAimedPoint | undefined {
  const own: IAimedPoint.IPlain | undefined = plain(target);
  if (own) return own;
  const from: IAimedPoint.IPlain[] = [];
  const measures: { person: string | null; name: keyof IAutoMovieBodyMeasure }[] = [];
  let bodied: boolean = false;
  return gather(target) ? { type: "composed", target, from, bodied, measures } : undefined;

  /** Collect what a target is stated from, false where some of it is unknown. */
  function gather(item: Context.IData<Target>): boolean {
    const point: IAimedPoint.IPlain | undefined = plain(item);
    if (point) {
      from.push(point);
      bodied ||= point.type === "own";
      return true;
    }
    switch (item.type) {
      case "root":
      case "link":
      case "place":
        if (item.entity !== undefined || (item.type === "place" && item.name !== "shoulder")) return false;
        bodied = true;
        return true;
      case "extended":
        bodied = true;
        return gather(item.of);
      case "offset":
        return gather(item.of);
      case "between":
        bodied ||= item.axes === "root";
        return gather(item.a) && gather(item.b);
      case "kept":
        return gather(item.of) && gather(item.from) && gather(item.to);
      case "aimed":
        return gather(item.at) && gather(item.toward) && gather(item.roll);
      case "turn":
        return gather(item.from) && gather(item.to) && gather(item.of);
      case "proportional":
        // The stance is read from the feet of the entered support, which the clock does not have.
        return item.axes !== "stance" && (item.yaw === undefined || typeof item.yaw === "number") &&
          (item.pitch === undefined || typeof item.pitch === "number") && gather(item.of) &&
          (!item.toward || gather(item.toward)) &&
          [item.x, item.y, item.z].every((length) => {
            if (!length) return true;
            if (length.factor !== undefined || Object.values(length.radii ?? {}).some((amount) => amount)) return false;
            for (const [name, share] of Object.entries(length.shares ?? {})) if (share)
              measures.push({ person: length.person ?? null, name: name as keyof IAutoMovieBodyMeasure });
            return !length.from || gather(length.from);
          });
      default:
        return false;
    }
  }
}

/** A target that is one point of the world, a prop or the performer's body. */
function plain(target: Context.IData<Target>): IAimedPoint.IPlain | undefined {
  if (target.type === "world") return { type: "world", frame: target.transform };
  if (target.type === "root") return target.entity ? { type: "prop", entity: target.entity } : undefined;
  if (target.type !== "site" || target.along) return undefined;
  if (target.entity) return { type: "prop", entity: target.entity, site: target.site };
  return humanSite(target.site) ? { type: "own", site: target.site } : undefined;
}
