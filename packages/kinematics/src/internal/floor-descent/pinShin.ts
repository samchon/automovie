import {
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieVector3 } from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IFloorWindow } from "./IFloorWindow";

/**
 * Lead a shin from one place on the floor to the next, as a foot swings.
 *
 * @param held The pin of the first place, whose height it leaves from.
 * @param next The pin of the next place.
 * @param lift Metres that it rises over the straight way halfway.
 */
export function pinShin(
  held: IBodyPin, before: IFloorWindow, next: IBodyPin, after: IFloorWindow, lift: number,
): IBodyPin {
  return { ...held, start: before.end, end: after.start, at({ filmSecond }: Reader.IInstant): IBodyPin.IPlace | null {
    if (filmSecond <= before.end || filmSecond >= after.start) return null;
    const from: IAutoMovieVector3 | null | undefined = held.at({ filmSecond: before.end, side: "left" })?.position;
    const to: IAutoMovieVector3 | null | undefined = next.at({ filmSecond: after.start, side: "right" })?.position;
    if (!from || !to) return null;
    const share: number = (filmSecond - before.end) / (after.start - before.end);
    const arch: number = 4 * share * (1 - share);
    return { position: V.addScaled(V.prepareLerp(from, to)(Ease.smootherstep(share)), { x: 0, y: 1, z: 0 }, lift * arch ** 2),
      rotation: null, reach: "along", terms: null };
  } };
}
