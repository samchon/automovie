import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { drawHumanHairNormal } from "./drawHumanHairNormal";
import { easeHumanHair as ease } from "./easeHumanHair";
import { rangeHumanHair } from "./rangeHumanHair";
import { spreadHumanHairLocks } from "./spreadHumanHairLocks";

/**
 * Stand a straight crop on the head, every hair from its own follicle.
 *
 * Hair rises off the skin, forward over the crown and down toward the sides and
 * the nape. It turns about a whorl at the back of the crown and gathers in
 * small tufts, four to a lock, that tilt their own way.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT),
 *   `build_qc_artist_textured_crop`. The contract's crop has one length all
 *   over and stands even, so the source's lengths, kicks and bends by lock are
 *   left out and its longest tuft takes that length. The source spaces 110 locks for 53 mm of
 *   hair. A shorter crop takes locks as much closer, which keeps their shape.
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e
 *   (MIT), `grow`: `Cut::Crew` for the lay over the crown, and `gather`, by
 *   which short hair gathers less. It could not cover the skin between tufts
 *   drawn together as far as longer hair's.
 *
 * @param cranium Head that carries the hair.
 * @param shell Skin the hair stays outside.
 * @param roots Follicles.
 * @param count Number of hairs, a leading share of the follicles.
 * @param points Points of every hair.
 * @param length Longest hair, metres.
 */
export function standHumanHair(
  cranium: Pick<IHumanHairCranium, "centre" | "height">,
  shell: IHumanHairShell,
  roots: IHumanHairRoots,
  count: number,
  points: number,
  length: number,
): IHumanHairStrands {
  const { pow }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const { centre, height }: typeof cranium = cranium;
  const { normals }: IHumanHairRoots = roots;
  const starts: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < starts.length; ++i) starts[i] = roots.positions[i]! - centre[i % 3]!;
  // The source writes its crown for a vertex 0.1 m over the centre.
  const crown = (y: number, from: number, over: number): number =>
    Math.min(1, Math.max(0, (0.1 * y / height - from) / over));

  const size: number = Math.min(count >> 5, Math.round(LOCKS * (LENGTH / length) ** 2));
  const leaders: readonly number[] = spreadHumanHairLocks(starts, size, Math.min(count, 8 * size));
  const random: IHumanHairRandom = createHumanHairRandom(202602);
  const tuftTilts: Float64Array = Float64Array.from({ length: 12 * size }, (): number =>
    0.18 * drawHumanHairNormal(random));
  const tuftSpans: Float64Array = Float64Array.from({ length: 4 * size }, (): number =>
    rangeHumanHair(random, 0.82, 1.18) / 1.18);

  const tufts: Uint32Array = new Uint32Array(count);
  const middles: Float64Array = new Float64Array(12 * size);
  const members: Uint32Array = new Uint32Array(4 * size);
  for (let i: number = 0; i < count; ++i) {
    let lock: number = 0;
    let least: number = Infinity;
    for (let l: number = 0; l < size; ++l) {
      const at: number = 3 * leaders[l]!;
      const dx: number = starts[3 * i]! - starts[at]!;
      const dy: number = starts[3 * i + 1]! - starts[at + 1]!;
      const dz: number = starts[3 * i + 2]! - starts[at + 2]!;
      const distance: number = dx * dx + dy * dy + dz * dz;
      if (distance >= least) continue;
      least = distance;
      lock = l;
    }
    const tuft: number = 4 * lock + Math.floor(4 * random.next());
    tufts[i] = tuft;
    ++members[tuft]!;
    for (let axis: number = 0; axis < 3; ++axis) middles[3 * tuft + axis]! += starts[3 * i + axis]!;
  }

  const positions: Float64Array = new Float64Array(3 * points * count);
  const radii: Float32Array = new Float32Array(points * count);
  const tones: Float32Array = new Float32Array(count);
  const keys: Uint32Array = roots.keys.slice(0, count);
  for (let i: number = 0; i < count; ++i) {
    const own: IHumanHairRandom = createHumanHairRandom(keys[i]!);
    const tuft: number = tufts[i]!;
    const x: number = starts[3 * i]!;
    const y: number = starts[3 * i + 1]!;
    const z: number = starts[3 * i + 2]!;
    const nx: number = normals[3 * i]!;
    const ny: number = normals[3 * i + 1]!;
    const nz: number = normals[3 * i + 2]!;
    const top: number = crown(y, 0.022, 0.070);

    // The turn about the whorl.
    const wx: number = x - WHORL[0];
    const wy: number = y - WHORL[1] * height / 0.1;
    const wz: number = z - WHORL[2];
    const away: number = Math.max(1e-4, Math.hypot(wx, wy, wz));
    let tx: number = ny * wz - nz * wy;
    let ty: number = nz * wx - nx * wz;
    let tz: number = nx * wy - ny * wx;
    const turn: number = 0.35 * Math.exp(-0.5 * (away / 0.045) ** 2) / Math.max(1e-6, Math.hypot(tx, ty, tz));
    tx *= turn;
    ty *= turn;
    tz *= turn;

    const rise: number = 0.45 + 0.55 * top;
    // Down and back at the sides, forward over the crown.
    const ahead: number = LAY * (top * CREW[0] - (1 - top) * 0.15);
    const above: number = LAY * (top * CREW[1] - (1 - top) * 0.98);
    let dx: number = rise * nx + ahead + tx + 0.45 * tuftTilts[3 * tuft]!;
    let dy: number = rise * ny + above + ty + 0.45 * tuftTilts[3 * tuft + 1]!;
    let dz: number = rise * nz + tz + 0.45 * tuftTilts[3 * tuft + 2]!;
    const norm: number = Math.max(1e-6, Math.hypot(dx, dy, dz));
    const span: number = length * tuftSpans[tuft]! * rangeHumanHair(own, 0.75, 1.20) / 1.20 / norm;
    dx *= span;
    dy *= span;
    dz *= span;
    const loose: boolean = own.next() < 0.045;
    const gather: number = (loose ? 0.12 / 0.68 : 1) * 0.48 * ease(0.005, 0.022, Math.hypot(dx, dy, dz));
    const mx: number = middles[3 * tuft]! / members[tuft]! - x;
    const my: number = middles[3 * tuft + 1]! / members[tuft]! - y;
    const mz: number = middles[3 * tuft + 2]! / members[tuft]! - z;
    tones[i] = 0.72 + 0.56 * own.next();
    // Fewer hairs than the source's are as much wider, which keeps the cover.
    const radius: number = rangeHumanHair(own, 34e-6, 46e-6) * HAIRS / count;
    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      const at: number = 3 * (points * i + k);
      const pull: number = gather * pow(t, 1.25);
      positions[at] = x + t * dx + pull * mx;
      positions[at + 1] = y + t * dy + pull * my;
      positions[at + 2] = z + t * dz + pull * mz;
      if (k > 0) shell.clear(positions, at, 0.0022 * Math.min(1, 3 * t));
      for (let axis: number = 0; axis < 3; ++axis) positions[at + axis]! += centre[axis]!;
      radii[points * i + k] = radius * (1 - 0.16 * t - 0.76 * t * t * t * t);
    }
  }
  return { count, points, positions, radii, tones, keys };
}

/** Locks of the source over the whole scalp. */
const LOCKS: number = 110;

/** Middle length of the source's hair over the crown, metres. */
const LENGTH: number = 0.053;

/** Whorl of the source from the centre of the head: forward, up, right, metres. */
const WHORL: readonly [number, number, number] = [-0.052, 0.088, 0.012];

/** Weight of the lay beside the rise. */
const LAY: number = 0.65;

/** Comb of the crew cut, forward and up, of unit length. */
const CREW: readonly [number, number] = [1 / Math.hypot(1, 0.4), 0.4 / Math.hypot(1, 0.4)];

/** Hairs of the source. */
const HAIRS: number = 125_000;
