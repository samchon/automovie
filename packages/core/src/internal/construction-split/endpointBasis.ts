import { powBinary64 } from "../binary64/binary64Operations";
import { endpointSlope } from "./endpointSlope";

/** A unit second derivative at the near end and zero through order two at the far end. */
export function endpointBasis(t: number): [number, number, number] {
  const r: number = 1 - t;
  return [
    (t * t * powBinary64(r, 3)) / 2,
    endpointSlope(t),
    r * (1 - 8 * t + 10 * t * t),
  ];
}
