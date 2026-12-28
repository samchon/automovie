import { difference } from "../authored-measures/difference";
import type { IObjectPart } from "./IObjectPart";

/**
 * A round cap or lid that is open at its underside, its rim on its own origin.
 *
 * @param cap Its outer radius at the rim and at the top, height, wall and roof, metres.
 * @param more Its place, matter and mass.
 */
export function capPiece(
  cap: {
    readonly radius: IObjectPart.Measure;
    readonly top: IObjectPart.Measure;
    readonly height: IObjectPart.Measure;
    readonly wall: IObjectPart.Measure;
    readonly roof: IObjectPart.Measure;
  },
  more: Omit<IObjectPart.IPiece, "shape" | "volume">,
): IObjectPart.IPiece {
  const { radius, top, height, wall, roof } = cap;
  const under: IObjectPart.Measure = difference<string>(height, roof);
  return {
    ...more,
    shape: {
      type: "ring",
      profile: [
        { x: 0, y: under },
        { x: difference<string>(top, wall), y: under },
        { x: difference<string>(radius, wall), y: 0 },
        { x: radius, y: 0 },
        { x: top, y: height },
        { x: 0, y: height },
      ],
    },
  };
}
