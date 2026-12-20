import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { CarDimension } from "./CarDimension";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/**
 * A wall or a deep panel: a rectangular bar from one station to another,
 * `width` thick across the car and `height` tall, whose axis lies at the middle
 * of both. It runs toward the front, so its section's depth stands upright.
 */
export function declareCarWall(
  row: Omit<IAutoMovieModelElement, "shape"> & {
    width: Bind<number>;
    height: Bind<number>;
    from: Bind<IAutoMovieModelAnchor>;
    to: Bind<IAutoMovieModelAnchor>;
  },
): Bind<IAutoMovieModelElement> {
  const { width, height, from, to, ...part } = row;
  return {
    ...part,
    shape: { type: "strut", section: { width, depth: height }, from, to },
  };
}
