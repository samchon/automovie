import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { bendHumanHairNormal } from "./bendHumanHairNormal";
import { createHumanHairRandom } from "./createHumanHairRandom";

/**
 * Draw hairs as one narrow ribbon each.
 *
 * A mesh cannot turn to the camera, so each ribbon lies along the head, turned
 * about its hair by a random angle. The light falls on the outward direction of
 * the head and not on the side of each hair. The two edges lean it to either
 * side, which lights the ribbon as the round shaft it stands for. It is wound
 * both ways, so its normals face out of the head from either side.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): of the shader of its strands
 *   one strip for each hair, lit by the way out of the head. It turns each strip to the
 *   camera, which this does not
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
  let entry: number = 0;
  for (let row: number = 0; row < count; ++row) {
    const i: number = hairs[row]!;
    const random: IHumanHairRandom = createHumanHairRandom(keys[i]! ^ SHADES);
    const roll: number = ROLL * random.signed();
    const cosine: number = AutoMovieGeometryMath.cos(roll);
    const sine: number = AutoMovieGeometryMath.sin(roll);
    // Slide a three-station window along the strand, repeating each end.
    const first: number = 3 * points * i;
    let x: number = way[first]!;
    let y: number = way[first + 1]!;
    let z: number = way[first + 2]!;
    let px: number = x;
    let py: number = y;
    let pz: number = z;
    let tx: number = 0;
    let ty: number = 1;
    let tz: number = 0;
    let lastX: number = 0;
    let lastY: number = 0;
    let lastZ: number = 0;
    for (let k: number = 0; k < points; ++k) {
      const point: number = points * i + k;
      const at: number = 3 * point;
      const last: boolean = k === points - 1;
      const nextX: number = last ? x : way[at + 3]!;
      const nextY: number = last ? y : way[at + 4]!;
      const nextZ: number = last ? z : way[at + 5]!;
      const dx: number = nextX - px;
      const dy: number = nextY - py;
      const dz: number = nextZ - pz;
      let norm: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      // A repeated tip retains the last tangent and its full diameter.
      if (norm > 0) {
        tx = dx / norm;
        ty = dy / norm;
        tz = dz / norm;
      }
      // The light takes this normal as it is. Squared to a hair that points at
      // the camera, it would turn aside and reflect as a grazed mirror.
      const [lx, ly, lz]: AutoMovieVector3Tuple = bendHumanHairNormal(
        x - centre[0],
        y - centre[1],
        z - centre[2],
        shade.tilts[at]!,
        shade.tilts[at + 2]!,
      );
      let nx: number = lx;
      let ny: number = ly;
      let nz: number = lz;
      const lean: number = nx * tx + ny * ty + nz * tz;
      nx -= lean * tx;
      ny -= lean * ty;
      nz -= lean * tz;
      norm = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (norm < 1e-3) {
        // A hair straight out of the head shows a side of it.
        [nx, ny, nz] = Math.abs(ty) < 0.9 ? [ty * tx, ty * ty - 1, ty * tz] : [tx * tx - 1, tx * ty, tx * tz];
        nx = -nx;
        ny = -ny;
        nz = -nz;
        norm = Math.sqrt(nx * nx + ny * ny + nz * nz);
      }
      nx /= norm;
      ny /= norm;
      nz /= norm;
      const bx: number = ty * nz - tz * ny;
      const by: number = tz * nx - tx * nz;
      const bz: number = tx * ny - ty * nx;
      const half: number = radii[point]!;
      const across: number = half * cosine;
      const out: number = half * sine;
      const ax: number = across * bx;
      const ay: number = across * by;
      const az: number = across * bz;
      const ox: number = out * nx;
      const oy: number = out * ny;
      const oz: number = out * nz;
      // A radial hair can see opposite sides of a lock between rows.
      // Join the nearer edges, carrying each edge's light with it. Use
      // both displacements, since the roll also turns the strip.
      const axisX: number = ax + ox;
      const axisY: number = ay + oy;
      const axisZ: number = az + oz;
      const flip: boolean = axisX * lastX + axisY * lastY + axisZ * lastZ < 0;
      lastX = flip ? -axisX : axisX;
      lastY = flip ? -axisY : axisY;
      lastZ = flip ? -axisZ : axisZ;
      const left: number = 2 * (points * row + k);
      const minus: number = 3 * left + (flip ? 3 : 0);
      const plus: number = 3 * left + (flip ? 0 : 3);
      positions[minus] = x - ax - ox;
      positions[minus + 1] = y - ay - oy;
      positions[minus + 2] = z - az - oz;
      positions[plus] = x + ax + ox;
      positions[plus + 1] = y + ay + oy;
      positions[plus + 2] = z + az + oz;
      normals[minus] = ROUND * lx - SIDE * bx;
      normals[minus + 1] = ROUND * ly - SIDE * by;
      normals[minus + 2] = ROUND * lz - SIDE * bz;
      normals[plus] = ROUND * lx + SIDE * bx;
      normals[plus + 1] = ROUND * ly + SIDE * by;
      normals[plus + 2] = ROUND * lz + SIDE * bz;
      for (let c: number = 0; c < 3; ++c) {
        const value = colours[at + c]!;
        colors[minus + c] = value;
        colors[plus + c] = value;
      }
      uvs[2 * left] = 0;
      uvs[2 * left + 2] = 1;
      uvs[2 * left + 3] = k / (points - 1);
      uvs[2 * left + 1] = uvs[2 * left + 3]!;
      if (k > 0) {
        indices[entry++] = left - 2;
        indices[entry++] = left - 1;
        indices[entry++] = left;
        indices[entry++] = left;
        indices[entry++] = left - 1;
        indices[entry++] = left + 1;
        indices[entry++] = left - 2;
        indices[entry++] = left;
        indices[entry++] = left - 1;
        indices[entry++] = left;
        indices[entry++] = left + 1;
        indices[entry++] = left - 1;
      }
      px = x;
      py = y;
      pz = z;
      x = nextX;
      y = nextY;
      z = nextZ;
    }
  }
  return { positions, indices, normals, uvs, colors, skin: null };
}

/** Opens the turn of a ribbon apart from its growth. */
const SHADES: number = 0x51ed270b;

/** Greatest turn of a ribbon about its hair, radians. */
const ROLL: number = 0.9;

/** A normal 40 degrees to its side at each edge. */
const ROUND: number = AutoMovieGeometryMath.cos((40 * Math.PI) / 180);
const SIDE: number = AutoMovieGeometryMath.sin((40 * Math.PI) / 180);
