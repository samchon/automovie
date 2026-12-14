import {
  IAutoMovieVector3,
  type IAutoMovieSkyIlluminance,
} from "@automovie/interface";

import { cosineHemisphereDirections } from "../sky-obstruction/cosineHemisphereDirections";
import { isRayObstructed } from "../sky-obstruction/isRayObstructed";
import { isSkyward } from "../sky-obstruction/isSkyward";

export function skyIlluminance(
  props: IAutoMovieSkyIlluminance.IProps,
): (point: IAutoMovieVector3) => number {
  const open: IAutoMovieVector3[] = cosineHemisphereDirections({
    normal: props.normal,
    count: props.count,
  }).filter((direction: IAutoMovieVector3): boolean =>
    isSkyward(direction, props.ground),
  );
  return (point: IAutoMovieVector3): number => {
    let visible: number = 0;
    for (const direction of open)
      if (
        !isRayObstructed({
          origin: point,
          direction,
          solids: props.solids,
          maxDistance: Infinity,
        })
      )
        ++visible;
    const illuminance: number = props.illuminance;
    const scaled: number = illuminance * visible;
    return Math.abs(scaled) !== Infinity || Math.abs(illuminance) === Infinity
      ? scaled / props.count
      : illuminance * (visible / props.count);
  };
}
