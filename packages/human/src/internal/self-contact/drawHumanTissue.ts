import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTissuePlace } from "./IHumanTissuePlace";

/**
 * Draw the soft tissue at a place as a segment from the posed skin inward.
 *
 * The segment follows the normal of the faces round the vertex, by area. Its length is the
 * thickness at rest.
 *
 * @returns The two ends, `[x, y, z, x, y, z]`, metres; empty where no tissue is known.
 */
export function drawHumanTissue(
  { vertex, tissue }: IHumanTissuePlace,
  indices: ArrayLike<number>,
  positions: ArrayLike<number>,
): number[] {
  if (tissue === null) return [];
  const place = (v: number): IAutoMovieVector3 => ({
    x: positions[3 * v]!,
    y: positions[3 * v + 1]!,
    z: positions[3 * v + 2]!,
  });
  let normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    if (a !== vertex && b !== vertex && c !== vertex) continue;
    const at: IAutoMovieVector3 = place(a);
    normal = AutoMovieGeometryVector3.add(
      normal,
      AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(place(b), at), AutoMovieGeometryVector3.subtract(place(c), at)),
    );
  }
  if (AutoMovieGeometryVector3.length(normal) === 0) return [];
  const from: IAutoMovieVector3 = place(vertex);
  const to: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    from,
    AutoMovieGeometryVector3.normalize(normal),
    -tissue.thickness,
  );
  return [from.x, from.y, from.z, to.x, to.y, to.z];
}
