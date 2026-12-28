import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

const { plus, times, sine, cosine } = MEASURE;

/** Corners of the round tube's section. */
const CORNERS: number = 12;

/**
 * A round ring about its own `+Y`, such as a lamp's tube or a hoop.
 *
 * @param radius From its middle to the middle of its tube, metres.
 * @param tube Radius of the tube, metres.
 * @param more Its place, matter and mass.
 */
export function torusPiece(
  radius: Measure,
  tube: Measure,
  more: Omit<IObjectPart.IPiece, "shape" | "volume">,
): IObjectPart.IPiece {
  return {
    ...more,
    shape: {
      type: "ring",
      profile: Array.from({ length: CORNERS }, (_, corner) => {
        const degrees: number = (360 * corner) / CORNERS;
        return {
          x: plus(radius, times(cosine(degrees), tube)),
          y: times(sine(degrees), tube),
        };
      }),
    },
    volume: times(2 * Math.PI * Math.PI, times(radius, times(tube, tube))),
  };
}
