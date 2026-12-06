import { dot } from "../vectors/vector3/dot";
import type { IBeamIlluminanceProps } from "./IBeamIlluminanceProps";
import { isRayObstructed } from "../sky-obstruction/isRayObstructed";

/*
 * Multiply declared beam illuminance by positive normal/sun incidence,
 * returning zero behind the face or when the convex-solid union blocks the sky
 * ray. Unit resolved directions are the caller premise; this helper does not
 * admit nonfinite arithmetic.
 *
 * One incidence check and at most one O(total solid planes) ray test allocate
 * only ray props, with no cached visibility or retained point.
 */
export function beamIlluminance(props: IBeamIlluminanceProps): number {
  const incidence: number = dot(
    props.normal,
    props.sun,
  );
  if (incidence <= 0) return 0;
  if (
    isRayObstructed({
      origin: props.point,
      direction: props.sun,
      solids: props.solids,
      maxDistance: Infinity,
    })
  )
    return 0;
  return props.illuminance * incidence;
}
