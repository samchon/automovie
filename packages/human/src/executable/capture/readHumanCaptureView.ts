import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";

/** Where each word of a view lies from the figure, which faces +Z with its right side at -X. */
const WORDS: Readonly<Record<string, AutoMovieVector3Tuple>> = {
  front: [0, 0, 1], back: [0, 0, -1], right: [-1, 0, 0], left: [1, 0, 0], above: [0, 1, 0], below: [0, -1, 0],
};

/**
 * Read a view by its name: words of the figure's own directions joined by hyphens.
 *
 * `front-right` looks from halfway between both, and `below-front-right` from
 * the corner of all three. Up stays up, except that a view from straight above has the figure's
 * front at the bottom of the picture and one from straight below at its top.
 */
export function readHumanCaptureView(name: string): IHumanCaptureBodyView {
  const direction: AutoMovieVector3Tuple = [0, 0, 0];
  for (const word of name.split("-")) {
    const way: AutoMovieVector3Tuple | undefined = WORDS[word];
    if (way === undefined) throw new Error(`The view ${name} has the unknown direction "${word}".`);
    for (const axis of [0, 1, 2] as const) direction[axis] += way[axis];
  }
  const [x, y, z] = direction;
  const length: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (length === 0) throw new Error(`The view ${name} looks from nowhere.`);
  return {
    name,
    direction: [x / length, y / length, z / length],
    up: x === 0 && z === 0 ? [0, 0, -Math.sign(y)] : [0, 1, 0],
  };
}
