import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * A wall or a deep panel: a rectangular bar from one station to another,
 * `width` thick across the car and `height` tall, whose axis lies at the middle
 * of both. It runs toward the front, so its section's depth stands upright.
 */
export function declareCarWall(
  row: Omit<IAutoMovieModelElement, "shape"> & {
    width: number;
    height: number;
    from: IAutoMovieModelAnchor;
    to: IAutoMovieModelAnchor;
  },
): IAutoMovieModelElement {
  const { width, height, from, to, ...part } = row;
  return {
    ...part,
    shape: { type: "strut", section: { width, depth: height }, from, to },
  };
}
