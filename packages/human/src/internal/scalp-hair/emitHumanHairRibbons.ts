import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { bendHumanHairNormal } from "./bendHumanHairNormal";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { enterHumanHair } from "./enterHumanHair";

/**
 * Draw hairs as one narrow ribbon each.
 *
 * A mesh cannot turn to the camera, so each ribbon lies along the head, turned
 * about its hair by a random angle. The light falls on the outward direction of
 * the head and not on the side of each hair. The two edges lean it to either
 * side, which lights the ribbon as the round shaft it stands for. It is wound
 * both ways, so its normals face out of the head from either side. It is opaque, so near its
 * root it is as narrow as it shows there.
 *
 * @reference Humanoit at ab8ca9cf (MIT), src/hair-studio/render.js, the vertex
 *   shader of its strands: one strip for each hair, lit by the way out of the
 *   head. It turns each strip to the camera, which this does not;
 *   https://github.com/azakhary/humanoit
 *
 * @param strands Hair of the cut.
 * @param shade Light that reaches it.
 * @param centre Middle of the head, figure metres.
 * @param colours Shade of every point, three factors each.
 * @param hairs Hairs to draw, in this order.
 */
export function emitHumanHairRibbons(
  strands: IHumanHairStrands,
  shade: Pick<IHumanHairShade, "tilts">,
  centre: AutoMovieVector3Tuple,
  colours: Float32Array,
  hairs: ArrayLike<number>,
): IAutoMovieMesh {
  const { points, positions: way, radii, keys }: IHumanHairStrands = strands;
  const count: number = hairs.length;
  const corners: number = 2 * count * points;
  const positions: number[] = new Array<number>(3 * corners);
  const normals: number[] = new Array<number>(3 * corners);
  const colors: number[] = new Array<number>(3 * corners);
  const uvs: number[] = new Array<number>(2 * corners);
  const indices: number[] = new Array<number>(12 * count * (points - 1));
  const arc: Float64Array = new Float64Array(points);
  let entry: number = 0;
  for (let row: number = 0; row < count; ++row) {
    const i: number = hairs[row]!;
    const random: IHumanHairRandom = createHumanHairRandom(keys[i]! ^ SHADES);
    const roll: number = ROLL * random.signed();
    const chance: number = random.next();
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * i + k);
      arc[k] = arc[k - 1]! + Math.hypot(way[at]! - way[at - 3]!, way[at + 1]! - way[at - 2]!, way[at + 2]! - way[at - 1]!);
    }
    const cosine: number = Math.cos(roll);
    const sine: number = Math.sin(roll);
    for (let k: number = 0; k < points; ++k) {
      const point: number = points * i + k;
      const at: number = 3 * point;
      const before: number = k === 0 ? at : at - 3;
      const after: number = k === points - 1 ? at : at + 3;
      const x: number = way[at]!;
      const y: number = way[at + 1]!;
      const z: number = way[at + 2]!;
      let tx: number = way[after]! - way[before]!;
      let ty: number = way[after + 1]! - way[before + 1]!;
      let tz: number = way[after + 2]! - way[before + 2]!;
      let norm: number = Math.hypot(tx, ty, tz) || 1;
      tx /= norm;
      ty /= norm;
      tz /= norm;
      // The light takes this normal as it is. Squared to a hair that points at
      // the camera, it would turn aside and reflect as a grazed mirror.
      const [lx, ly, lz]: AutoMovieVector3Tuple = bendHumanHairNormal(
        x - centre[0], y - centre[1], z - centre[2], shade.tilts[at]!, shade.tilts[at + 2]!,
      );
      let nx: number = lx;
      let ny: number = ly;
      let nz: number = lz;
      const lean: number = nx * tx + ny * ty + nz * tz;
      nx -= lean * tx;
      ny -= lean * ty;
      nz -= lean * tz;
      norm = Math.hypot(nx, ny, nz);
      if (norm < 1e-3) {
        // A hair straight out of the head shows a side of it.
        [nx, ny, nz] = Math.abs(ty) < 0.9 ? [ty * tx, ty * ty - 1, ty * tz] : [tx * tx - 1, tx * ty, tx * tz];
        nx = -nx;
        ny = -ny;
        nz = -nz;
        norm = Math.hypot(nx, ny, nz);
      }
      nx /= norm;
      ny /= norm;
      nz /= norm;
      const bx: number = ty * nz - tz * ny;
      const by: number = tz * nx - tx * nz;
      const bz: number = tx * ny - ty * nx;
      const t: number = k / (points - 1);
      const half: number = radii[point]! * enterHumanHair(arc[k]!, arc[points - 1]!, chance);
      for (let side: number = 0; side < 2; ++side) {
        const sign: number = 2 * side - 1;
        const corner: number = 2 * (points * row + k) + side;
        const across: number = sign * half * cosine;
        const out: number = sign * half * sine;
        positions[3 * corner] = x + across * bx + out * nx;
        positions[3 * corner + 1] = y + across * by + out * ny;
        positions[3 * corner + 2] = z + across * bz + out * nz;
        normals[3 * corner] = ROUND * lx + sign * SIDE * bx;
        normals[3 * corner + 1] = ROUND * ly + sign * SIDE * by;
        normals[3 * corner + 2] = ROUND * lz + sign * SIDE * bz;
        for (let c: number = 0; c < 3; ++c) colors[3 * corner + c] = colours[at + c]!;
        uvs[2 * corner] = side;
        uvs[2 * corner + 1] = t;
      }
      if (k > 0) {
        const c: number = 2 * (points * row + k);
        for (const value of [c - 2, c - 1, c, c, c - 1, c + 1, c - 2, c, c - 1, c, c + 1, c - 1])
          indices[entry++] = value;
      }
    }
  }
  return { positions, indices, normals, uvs, colors, skin: null };
}

/** Opens the turn of a ribbon apart from its growth. */
const SHADES: number = 0x51ed270b;

/** Greatest turn of a ribbon about its hair, radians. */
const ROLL: number = 0.9;

/** A normal 40 degrees to its side at each edge. */
const ROUND: number = Math.cos((40 * Math.PI) / 180);
const SIDE: number = Math.sin((40 * Math.PI) / 180);
