import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieBodySet, IAutoMovieVector3 } from "@automovie/interface";

import type { ITrialReader } from "./ITrialReader";
import { readRig } from "./readRig";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** The capsules of some links at a second: both ends of the axis in the world and the radius. */
function capsulesOf(reader: ITrialReader, links: readonly IAutoMovieBodySet.IPart[], second: number): readonly { readonly from: IAutoMovieVector3; readonly to: IAutoMovieVector3; readonly radius: number }[] {
  return links.flatMap(({ body, part }) => {
    const place = AutoMovieGeometryRigidTransform.prepareCompose(reader.frame(body, part, second));
    return (readRig(reader.staging, body).links.find(({ id }) => id === part)?.solids ?? []).flatMap((solid) => {
      if (solid.kind !== "capsule") return [];
      const along = AutoMovieGeometryRigidTransform.prepareCompose(place(solid.transform));
      const end = (y: number): IAutoMovieVector3 => along({ position: { x: 0, y, z: 0 }, rotation: TRIAL_ORIGIN.rotation }).position;
      return [{ from: end(-solid.halfLength), to: end(solid.halfLength), radius: solid.radius }];
    });
  });
}

/** The deepest overlap between the capsules of two groups of links, metres. Negative while they are apart. Other solids are left out. */
export function measureOverlap(reader: ITrialReader, some: readonly IAutoMovieBodySet.IPart[], others: readonly IAutoMovieBodySet.IPart[], second: number): number {
  const other = capsulesOf(reader, others, second);
  return Math.max(...capsulesOf(reader, some, second).flatMap((one) => other.map((two) =>
    one.radius + two.radius - AutoMovieGeometryMath.segmentSegmentDistance(one.from, one.to, two.from, two.to))));
}
