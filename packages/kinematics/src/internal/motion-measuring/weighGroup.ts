import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGroupLoad } from "./IGroupLoad";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { SPREAD_ROUNDING } from "./SPREAD_ROUNDING";
import { addWrench } from "./addWrench";
import { spreadTimes } from "./spreadTimes";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** What has to act on some bodies together about their common centre, or what is missing. */
export function weighGroup(
  group: Int32Array,
  weigh: (body: number) => IWeighedBody | string,
): IGroupLoad | string {
  const weighed: IWeighedBody[] = [];
  for (const body of group) {
    const one: IWeighedBody | string = weigh(body);
    if (typeof one === "string") return one;
    weighed.push(one);
  }
  const { addScaled, length, scale, subtract } = AutoMovieGeometryVector3;
  const mass: number = weighed.reduce((sum, one) => sum + one.mass, 0);
  if (mass <= 0) return "The supported group has no positive mass to weigh.";
  const centre: IAutoMovieVector3 = scale(
    weighed.reduce((sum, one) => addScaled(sum, one.centre, one.mass), NONE),
    1 / mass,
  );
  let whole: IWrench = { force: NONE, moment: NONE };
  let [force, moment]: [number, number] = [0, 0];
  for (const one of weighed) {
    const offset: IAutoMovieVector3 = subtract(one.centre, centre);
    const before: IAutoMovieVector3 = whole.force;
    for (let link: number = 0; link < one.wrenches.length; ++link)
      if (!one.attached || one.attached[link])
        whole = addWrench(whole, one.wrenches[link]!, 1, offset);
    if (!one.spread) continue;
    // The place of the sum stays, so a lever only carries what its force changes.
    const lever: number = length(offset);
    force += one.spread.force;
    moment += one.spread.moment + spreadTimes(lever, one.spread.force);
    if (one.spread.force > 0)
      moment += SPREAD_ROUNDING * lever * length(subtract(whole.force, before));
  }
  return { mass, centre, whole, spread: { force, moment } };
}
