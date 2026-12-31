import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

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
  more: Omit<IObjectPart.IPiece, "shape">,
): IObjectPart.IPiece {
  return {
    ...more,
    shape: { type: "torus", radius, tube, sides: 12 },
  };
}
