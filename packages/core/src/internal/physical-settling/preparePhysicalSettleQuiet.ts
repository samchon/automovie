import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";

/**
 * Prepare whether no point of any of the body's segments moves the contact
 * tolerance in one cached interval. `(|v| + |w| r) / rate`, with `r` the
 * farthest corner of the segment's collider bounds from its centre of mass,
 * bounds every point's travel: `|v + w x p| <= |v| + |w| |p|`.
 */
export function preparePhysicalSettleQuiet(
  context: IPhysicalSettlingContext,
  at: number,
  colliderPlaces: ReadonlyMap<AutoMovieCoreXpbdBody, readonly number[]>,
): (scene: readonly (IPhysicalSettlingBox | undefined)[]) => boolean {
  const { input, bound }: IPhysicalSettlingContext = context;
  const limit: number = input.contactTolerance! * input.rate;
  const segments = bound.segments[at]!.map((rigid) => ({
    rigid,
    places: colliderPlaces.get(rigid) ?? [],
  }));
  return (scene: readonly (IPhysicalSettlingBox | undefined)[]): boolean => {
    for (const { rigid, places } of segments) {
      const centre: IAutoMovieVector3 = rigid.worldCom();
      let reach: number = 0;
      for (const place of places) {
        const entry: IPhysicalSettlingBox | undefined = scene[place];
        if (entry === undefined) continue;
        for (const x of [entry.box.min.x, entry.box.max.x])
          for (const y of [entry.box.min.y, entry.box.max.y])
            for (const z of [entry.box.min.z, entry.box.max.z])
              reach = Math.max(
                reach,
                length(subtract({ x, y, z }, centre)),
              );
      }
      if (
        length(rigid.linvel()) + length(rigid.angvel()) * reach >
        limit
      )
        return false;
    }
    return true;
  };
}
