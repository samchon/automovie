import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";


/** The anchor moved on by more metres along each axis, after its own offset. */
export function shiftCarAnchor(
  anchor: IAutoMovieModelAnchor,
  offset: Readonly<Partial<IAutoMovieVector3>>,
): IAutoMovieModelAnchor {
  const { x = 0, y = 0, z = 0 } = anchor.offset ?? {};
  return {
    ...anchor,
    offset: {
      x: (x + (offset.x ?? 0)),
      y: (y + (offset.y ?? 0)),
      z: (z + (offset.z ?? 0)),
    },
  };
}
