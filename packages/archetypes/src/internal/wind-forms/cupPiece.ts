import type { IObjectPart } from "../object-parts/IObjectPart";
import { turnedPiece } from "../object-parts/turnedPiece";
import { drawFlare } from "../wind-instrument/drawFlare";

/**
 * The cup mouthpiece of a brass instrument along its own `+Y`, its shank at the origin and its rim
 * with the cup at the other end.
 *
 * @param stations Its heights from low to high with the outer radius and the bore at each, metres.
 *   Without a bore at the shank the cup ends in a bowl over the station before its rim.
 * @param more Its place, matter and mass.
 */
export function cupPiece(
  stations: Parameters<typeof turnedPiece>[0],
  more: Omit<IObjectPart.IPiece, "shape" | "volume" | "drawing">,
): IObjectPart.IPiece {
  return {
    ...turnedPiece(stations, more),
    drawing: drawFlare<string>(
      stations.map(({ y, radius, bore }) => ({ y, outer: radius, inner: bore })),
      { rim: "lips" },
    ),
  };
}
