import { powBinary64 } from "../../binary64/binary64Operations";
import { hypotBinary64 } from "../../binary64/binary64Operations";

/** Signed curvature at one end of a rational quadratic with weights 1, w, 1. */
export function chainEndpointCurvature(
  turn: number,
  twoWW: number,
  edgeX: number,
  edgeY: number,
): number {
  return turn / (twoWW * powBinary64(hypotBinary64(edgeX, edgeY), 3));
}
