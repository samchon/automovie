import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareTurn } from "./prepareTurn";

/**
 * A bound's two inward normals, as world directions whose dot with the
 * shoulder-to-elbow vector is its projected normal's dot: from the hip's offset
 * from the shoulder and the bound's plane direction.
 */
export function prepareNormals(
  bound: number,
  up: IAutoMovieVector3,
): (hip: IAutoMovieVector3, along: IAutoMovieVector3) => IAutoMovieVector3[] {
  const b: number = (bound * Math.PI) / 180;
  const p: (h: readonly [number, number]) => [number, number] = prepareTurn(b);
  const q: (h: readonly [number, number]) => [number, number] = prepareTurn(-b);
  return (
    hip: IAutoMovieVector3,
    along: IAutoMovieVector3,
  ): IAutoMovieVector3[] => {
    const h: readonly [number, number] = [
      AutoMovieCoreVector3.dot(hip, along),
      AutoMovieCoreVector3.dot(hip, up),
    ];
    if (Math.hypot(...h) <= 1e-9) return [];
    const forth: [number, number] = p(h);
    const back: [number, number] = q(h);
    const sides: [number, number][] = [
      [forth[1], -forth[0]],
      [-back[1], back[0]],
    ];
    return sides.map(([x, y]: [number, number]): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(along, x),
        AutoMovieCoreVector3.scale(up, y),
      ),
    );
  };
}
