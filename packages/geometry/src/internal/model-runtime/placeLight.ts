import type {
  IAutoMovieLight,
  IAutoMovieModelLight,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";

/** A quarter turn about X, which brings the -Z of a light to the +Y of its anchor. */
const AIM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};

/** Stand a light of a model in a frame along whose `+Y` it shines. */
export function placeLight(
  { at: _at, ...light }: IAutoMovieModelLight,
  frame: IAutoMovieTransform,
): IAutoMovieLight {
  return { ...light, transform: compose(frame, AIM) };
}
