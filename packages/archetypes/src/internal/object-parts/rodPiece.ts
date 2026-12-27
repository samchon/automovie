import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "./IObjectPart";
import { tubeVolume } from "./tubeVolume";

/**
 * A round rod or pipe along its own `+Y`, about its own middle.
 *
 * @param radius Its outer radius, metres.
 * @param length Its length, metres.
 * @param more Its place, matter and mass, and `bore`, the inner radius of a pipe.
 */
export function rodPiece(
  radius: IObjectPart.Measure,
  length: IObjectPart.Measure,
  more: Omit<IObjectPart.IPiece, "shape" | "volume"> & {
    readonly bore?: IObjectPart.Measure;
  },
): IObjectPart.IPiece {
  const { bore = 0, ...rest } = more;
  return {
    ...rest,
    shape: {
      type: "tube",
      stations: [
        { y: scaled(-0.5, length), outer: radius, inner: bore },
        { y: scaled(0.5, length), outer: radius, inner: bore },
      ],
    },
    volume: tubeVolume(radius, bore, length),
  };
}
