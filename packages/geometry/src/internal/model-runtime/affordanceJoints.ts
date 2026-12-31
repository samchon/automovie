import type {
  IAutoMovieModelPlace,
  IAutoMovieModelPlaceJoint,
  IAutoMovieModelProducts,
  IAutoMovieTransform,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { jointTraits } from "../affordance-admission/jointTraits";
import { compose } from "../rigid-transforms/transform/compose";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

/** Read the single-axis joints of a drawing supplied without an entity. */
export function affordanceJoints(
  places: readonly IAutoMovieModelPlace[],
  parts: ReadonlySet<string>,
  links: Map<string, string>,
): Pick<IModelRecord, "joints" | "sites"> {
  const joints: IAutoMovieModelProducts.IJoint[] = [];
  const local: Map<string, IAutoMovieTransform> = new Map();
  const children: Map<string, IAutoMovieModelPlaceJoint[]> = new Map();
  const ready: IAutoMovieModelPlaceJoint[] = [];
  const seen: Set<string> = new Set();
  for (const place of places) {
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    if (place.kind === undefined) continue;
    if (place.rides === undefined) ready.push(place);
    else {
      const group = children.get(place.rides);
      if (group) group.push(place);
      else children.set(place.rides, [place]);
    }
  }
  // Admission reports broken chains and cycles. Only reachable joints can pose parts.
  for (const place of ready) {
    const { id, kind, frame, rides } = place;
    const { turns, way } = jointTraits(place);
    const { minimum, maximum } = affordanceTravelRange(place);
    const owned: string[] = [];
    for (const part of place.parts ?? []) {
      if (!parts.has(part) || links.has(part)) continue;
      links.set(part, id);
      owned.push(part);
    }
    joints.push({
      id, kind, parent: rides ?? null,
      rest: rides === undefined ? frame : compose(local.get(rides)!, frame),
      parts: owned,
      axes: [{
        channel: "travel", direction: way, unit: turns ? "deg" : "m",
        range: minimum === null || maximum === null ? null : [minimum, maximum],
      }],
    });
    local.set(id, invertFrame(frame));
    for (const child of children.get(id) ?? []) ready.push(child);
  }
  const sites: IModelRecord["sites"] = places.map((affordance) => {
    const { id, rides, frame } = affordance;
    const link: string | undefined = affordance.kind === undefined ? rides : id;
    const inverse: IAutoMovieTransform | undefined = link === undefined ? undefined : local.get(link);
    return link !== undefined && inverse
      ? { id, link, affordance: { ...affordance, frame: compose(inverse, frame) } }
      : { id, link: "root", affordance };
  });
  return { joints, sites };
}
