import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";

import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { easeHumanHair as ease } from "./easeHumanHair";

/**
 * Draw every hair as one narrow ribbon.
 *
 * The shades are those of `shadeFiber` in Humanoit's
 * src/hair-studio/strand-detail.js at ab8ca9cf (MIT): a hair has a brightness
 * of its own, its first 34 mm are darker and its tip lighter, `environment`
 * dims what lies under other hair and `bent` tilts the light at the edge of a
 * lock.
 *
 * Both sources turn a ribbon to the camera in a shader. A mesh cannot, so each
 * ribbon lies along the head, turned about its hair by a random angle. As in
 * the source, the light falls on the outward direction of the head and not on
 * the side of each hair. The two edges lean it to either side, which lights the
 * ribbon as the round shaft it stands for. It is wound both ways, so its normals face out of the head from
 * either side.
 *
 * @param strands Hair of the cut.
 * @param shade Light that reaches it.
 * @param centre Middle of the head, figure metres.
 * @param blend Pigmented strands of a mixture, null for a single colour.
 */
export function emitHumanHairRibbons(
  strands: IHumanHairStrands,
  shade: Pick<IHumanHairShade, "sky" | "tilts">,
  centre: AutoMovieVector3Tuple,
  blend: IHumanHairBlend | null,
): IAutoMovieMesh {
  const { count, points, positions: way, radii, tones, keys }: IHumanHairStrands = strands;
  const corners: number = 2 * count * points;
  const positions: number[] = new Array<number>(3 * corners);
  const normals: number[] = new Array<number>(3 * corners);
  const colors: number[] = new Array<number>(3 * corners);
  const uvs: number[] = new Array<number>(2 * corners);
  const indices: number[] = new Array<number>(12 * count * (points - 1));
  let entry: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const random: IHumanHairRandom = createHumanHairRandom(keys[i]! ^ SHADES);
    const roll: number = ROLL * random.signed();
    const cosine: number = Math.cos(roll);
    const sine: number = Math.sin(roll);
    const dye: readonly number[] = blend !== null && random.next() >= blend.share ? blend.pigment : WHITE;
    let arc: number = 0;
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
      // Out of the head, bent toward the open side of the lock.
      let nx: number = x - centre[0];
      let ny: number = Math.max(0, y - centre[1]);
      let nz: number = z - centre[2];
      norm = Math.hypot(nx, ny, nz) || 1;
      nx /= norm;
      ny /= norm;
      nz /= norm;
      const wx: number = nx + BEND * shade.tilts[at]!;
      const wz: number = nz + BEND * shade.tilts[at + 2]!;
      norm = Math.hypot(wx, ny, wz) || 1;
      nx = 0.44 * nx + 0.56 * wx / norm;
      ny = 0.44 * ny + 0.56 * ny / norm;
      nz = 0.44 * nz + 0.56 * wz / norm;
      norm = Math.hypot(nx, ny, nz) || 1;
      // The light takes this normal as it is. Squared to a hair that points at
      // the camera, it would turn aside and reflect as a grazed mirror.
      const lx: number = nx / norm;
      const ly: number = ny / norm;
      const lz: number = nz / norm;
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
      const half: number = radii[point]!;
      if (k > 0) arc += Math.hypot(x - way[at - 3]!, y - way[at - 2]!, z - way[at - 1]!);
      const root: number = 1 - 0.32 * 0.48 * (1 - ease(0, 0.034, arc));
      const open: number = (0.036 + 0.176 * shade.sky[point]! ** 2) / (0.036 + 0.176);
      const light: number =
        tones[i]! * root * (1 + 0.06 * ease(0.42, 1, t)) * open / HUMAN_HAIR_BRIGHTEST;
      for (let side: number = 0; side < 2; ++side) {
        const sign: number = 2 * side - 1;
        const corner: number = 2 * point + side;
        const across: number = sign * half * cosine;
        const out: number = sign * half * sine;
        positions[3 * corner] = x + across * bx + out * nx;
        positions[3 * corner + 1] = y + across * by + out * ny;
        positions[3 * corner + 2] = z + across * bz + out * nz;
        normals[3 * corner] = ROUND * lx + sign * SIDE * bx;
        normals[3 * corner + 1] = ROUND * ly + sign * SIDE * by;
        normals[3 * corner + 2] = ROUND * lz + sign * SIDE * bz;
        colors[3 * corner] = light * dye[0]!;
        colors[3 * corner + 1] = light * dye[1]!;
        colors[3 * corner + 2] = light * dye[2]!;
        uvs[2 * corner] = side;
        uvs[2 * corner + 1] = t;
      }
      if (k > 0) {
        const c: number = 2 * point;
        for (const value of [c - 2, c - 1, c, c, c - 1, c + 1, c - 2, c, c - 1, c, c + 1, c - 1])
          indices[entry++] = value;
      }
    }
  }
  return { positions, indices, normals, uvs, colors, skin: null };
}

/** Opens a hair's shading apart from its growth. */
const SHADES: number = 0x51ed270b;

/** Greatest turn of a ribbon about its hair, radians. */
const ROLL: number = 0.9;

/** Bend of the normal by the density's slope, 2.2 of the source by 330 / 255. */
const BEND: number = 2.2 * 330 / 255;

/** A normal 40 degrees to its side at each edge. */
const ROUND: number = Math.cos((40 * Math.PI) / 180);
const SIDE: number = Math.sin((40 * Math.PI) / 180);

/** Dye of a strand that shows the material's own colour. */
const WHITE: readonly number[] = [1, 1, 1];
