import type { IAutoMovieTransform } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion/multiply";
import type { IPartMassContribution } from "./IPartMassContribution";

type Item = IAutoMovieGeometryPartCompiled.IMassItem;

/** Place contributions in the same order and frames for direct and delayed compilation. */
export function placePartMass(
  items: readonly Item[],
  frames: ReadonlyMap<string, IAutoMovieTransform>,
): IPartMassContribution[] {
  const points = new Map<string, ReturnType<typeof preparePoint>>();
  return items.map((item) => {
    const frame = frames.get(item.link) ?? identity();
    let point = points.get(item.link);
    if (!point) {
      point = preparePoint({ position: frame.translation, rotation: frame.rotation });
      points.set(item.link, point);
    }
    return {
      partId: item.partId,
      link: item.link,
      mass: item.mass,
      centerOfMass: point(item.localCom),
      inertia: item.inertia,
      inertiaRotation: multiply(frame.rotation, item.localInertiaRotation),
      path: item.path,
    };
  });
}
