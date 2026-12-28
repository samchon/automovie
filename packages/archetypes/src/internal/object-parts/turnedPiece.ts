import type { IObjectPart } from "./IObjectPart";

/**
 * A round body turned about its own `+Y` from its outline, solid or with a bore through it.
 *
 * @param outline The heights from low to high with the outer radius and the bore at each, metres.
 * @param more Its place, matter and mass, and the `arc` it covers, degrees from `+X` toward `+Z`.
 */
export function turnedPiece(
  outline: readonly [ITurnedStation, ITurnedStation, ...ITurnedStation[]],
  more: Omit<IObjectPart.IPiece, "shape" | "volume"> & {
    readonly arc?: {
      readonly from: IObjectPart.Measure;
      readonly to: IObjectPart.Measure;
    };
  },
): IObjectPart.IPiece {
  const { arc, ...rest } = more;
  return {
    ...rest,
    shape: {
      type: "tube",
      stations: outline.map(({ y, radius, bore = 0 }) => ({
        y,
        outer: radius,
        inner: bore,
      })),
      ...(arc !== undefined ? { arc } : {}),
    },
  };
}

interface ITurnedStation {
  readonly y: IObjectPart.Measure;
  readonly radius: IObjectPart.Measure;
  readonly bore?: IObjectPart.Measure;
}
