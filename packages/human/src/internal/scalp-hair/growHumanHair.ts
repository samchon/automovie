import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_SOURCE_HEAD as HEAD } from "./HUMAN_HAIR_SOURCE_HEAD";
import type { IHumanHairCut } from "./IHumanHairCut";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { easeHumanHair as ease } from "./easeHumanHair";
import { reachHumanHair } from "./reachHumanHair";
import { turnHumanHairWhorl } from "./turnHumanHairWhorl";

/**
 * Grow every hair of a crop or a short cut from its own follicle.
 *
 * The contract gives what the source draws per cut: the longest hair, how a
 * short cut tapers to the sides and the back, and the curl. The source's own
 * coil law winds the contract's helix. Coils also turn about the whorl of a
 * standing crop, in the share that it has of that crop's lay of 0.65. They turn
 * the other way, as whorls of either sense occur: the locks here lean toward the
 * whorl's side, and the crop's own sense would open the scalp between them.
 *
 * The source writes its laws for one head and one curvature, so the result is
 * kept off every other head's skin and ears.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT), `grow` and
 *   `lock_guide`, ported. A short cut is its `Cut::Sweep`, the shortest crop its
 *   `Cut::Buzz`, and a crop that falls or curls its profile 4.
 * @reference Humanoit src/hair-studio/render.js at ab8ca9cf (MIT), `outsideSkin`: hair
 *   moved out of the skin.
 *
 * @param cranium Head that carries the hair.
 * @param shell Skin the hair stays outside.
 * @param roots Follicles.
 * @param count Follicles to grow, a leading share of them.
 * @param cut Style, length and curl.
 */
export function growHumanHair(
  cranium: Pick<IHumanHairCranium, "breadth" | "centre" | "depth" | "height">,
  shell: IHumanHairShell,
  roots: IHumanHairRoots,
  count: number,
  cut: IHumanHairCut,
): IHumanHairStrands {
  const { style, helix, points }: IHumanHairCut = cut;
  const { sin, cos }: Math = Math;
  const [cx, cy, cz]: IHumanHairCranium["centre"] = cranium.centre;
  const positions: Float64Array = new Float64Array(3 * points * count);
  const radii: Float32Array = new Float32Array(points * count);
  const tones: Float32Array = new Float32Array(count);
  const keys: Uint32Array = roots.keys.slice(0, count);
  const longest: number = 1000 * reachHumanHair(cut.length, helix);
  const buzz: boolean = style === "crop" && helix === null && longest < BUZZ;
  const profile: 0 | 4 = style === "short" || buzz ? 0 : 4;
  const scatter: number = profile === 0 ? 1 : 0.64;
  // Hairs left out for the budget widen the others, which keeps the cover.
  const wider: number = roots.count / count;

  for (let i: number = 0; i < count; ++i) {
    const random: IHumanHairRandom = createHumanHairRandom(keys[i]!);
    // The laws are written across, up and forward on the source's head, in
    // millimetres.
    const x: number = 1000 * HEAD.breadth * (roots.positions[3 * i +
      2]! -
      cz) /
      cranium.breadth;
    const y: number = 1000 *
      (HEAD.eyes +
      HEAD.height * (roots.positions[3 * i +
      1]! -
      cy) / cranium.height);
    const z: number = 1000 *
      (HEAD.middle +
      HEAD.depth * (roots.positions[3 *
      i]! -
      cx) / cranium.depth);
    const nx: number = roots.normals[3 * i + 2]!;
    const ny: number = roots.normals[3 * i + 1]!;
    const nz: number = roots.normals[3 * i]!;

    const top: number = ease(1650, 1694, y + 0.30 * z - 0.16 * Math.abs(x)) *
      (1 - ease(52, 79, Math.abs(x)));
    const edge: number = ease(-2, 11, 1000 * roots.edges[i]!);
    const curl: number = sin(0.13 * z + 0.07 * x + 0.11 * y);
    const strip: number = sin(
      0.39 * x + 1.25 * curl + 0.18 * y + 0.78 * sin(0.20 * x),
    );
    const wave: number = sin(0.22 * z + 0.12 * x + 0.08 * y + 0.47 * strip);
    const fringe: number = ease(35, 92, z);
    const extra: number = profile === 0 ? 0 : (1 - top) * ease(72, 31, z);

    let gx: number = 0;
    let gy: number = 0;
    let gz: number = 0;
    let turning: number = 0;
    let shape: number = 0;
    let grain: number = 0.6 * strip + 0.4 * wave;
    if (profile !== 0) {
      const ix: number = Math.round(x / 13 + 0.14 * wave);
      const iy: number = Math.round(y / 13 + 0.14 * curl);
      const iz: number = Math.round(z / 13 + 0.14 * strip);
      const lock: IHumanHairRandom = createHumanHairRandom(
        Math.imul(ix, 0x8da6b343) ^ Math.imul(iy, 0xd8163841) ^ Math.imul(iz, 0xcb1ab31f),
      );
      gx = (ix + 0.17 * lock.signed()) * 13 - x;
      gy = (iy + 0.17 * lock.signed()) * 13 - y;
      gz = (iz + 0.17 * lock.signed()) * 13 - z;
      turning = lock.signed();
      shape = lock.signed();
      grain = 0.3 * grain + 0.7 * shape;
    }

    let lift: number;
    let comb: readonly [number, number, number] = [
      0.25 + 0.28 * strip + 0.18 * curl + 0.15 * ease(27, 60, Math.abs(x)) * Math.sign(x),
      -0.32,
      1,
    ];
    if (style === "short") {
      const part: number = ease(-43, -37, x - 0.06 * z + 0.8 * curl);
      comb = [2 * part - 1, 0.69 * fringe, -0.26 + 0.20 * wave];
      lift = 0.245 + 0.055 * fringe + 0.037 * wave;
    } else if (buzz) {
      comb = [0.21, -0.36, 1];
      lift = 0.5;
    } else {
      comb = [
        0.82 * 0.52 * turning + 0.18 * comb[0], 0.82 * -0.92 + 0.18 * comb[1], 0.82 * 0.73 + 0.18 * comb[2],
      ];
      lift = 0.195 + 0.05 * grain;
    }

    // The contract's taper of a short cut.
    const share: number = style === "short"
      ? top + (1 - top) * (0.77 - 0.25 * ease(20, -60, z))
      : 1;
    const boundary: number = 0.47 +
      0.53 * edge +
      (profile === 4 ? 0.32 * (1 - edge) * fringe * top : 0);
    const span: number = longest * share * boundary *
      (1 +
        0.10 * grain +
        0.105 * scatter * random.signed()) / (1.10 +
        0.105 * scatter);
    lift *= 0.87 + 0.13 * random.signed();

    const [forward, up, right]: AutoMovieVector3Tuple = helix === null
      ? [0, 0, 0]
      : turnHumanHairWhorl(
          [
            roots.positions[3 * i]! - cx,
            roots.positions[3 * i + 1]! - cy,
            roots.positions[3 * i + 2]! - cz,
          ],
          [nz, ny, nx],
          cranium.height,
        );
    const fx: number = (1 -
      top) * 0.15 * Math.sign(x) + top * comb[0] -
      right / 0.65;
    const fy: number = top - 1 + top * comb[1] - up / 0.65;
    const fz: number = (1 -
      top) * (-0.32 +
      0.37 * ease(14, 40, z)) + top * comb[2] -
      forward / 0.65;
    const lean: number = fx * nx + fy * ny + fz * nz;
    let dx: number = fx - lean * nx;
    let dy: number = fy - lean * ny;
    let dz: number = fz - lean * nz;
    let norm: number = Math.hypot(dx, dy, dz) || 1;
    dx /= norm;
    dy /= norm;
    dz /= norm;
    const swing: number = 0.22 * grain + 0.14 * scatter * random.signed();
    const ax: number = dx + swing * (ny * dz - nz * dy);
    const ay: number = dy + swing * (nz * dx - nx * dz);
    const az: number = dz + swing * (nx * dy - ny * dx);
    norm = Math.hypot(ax, ay, az) || 1;
    dx = ax / norm;
    dy = ay / norm;
    dz = az / norm;
    const lx: number = ny * dz - nz * dy;
    const ly: number = nz * dx - nx * dz;
    const lz: number = nx * dy - ny * dx;

    const gather: number = 0.48 * ease(5, 22, span);
    const deep: number = gx * nx + gy * ny + gz * nz;
    const radius: number = wider *
      (buzz ? 0.000125 : 0.000093) *
      (0.67 +
      0.33 * edge) *
      (1 +
      0.21 * random.signed());
    const bend: number = 0.07 * wave + 0.025 * random.signed();
    tones[i] = (0.72 + 0.56 * random.next()) * (1 + 0.04 / 0.62 * grain);

    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      const arch: number = t * (1 - t);
      let twist: number = 0;
      let rise: number = 0;
      if (helix !== null) {
        const phase: number = 2 * Math.PI * 0.001 * span * t / helix.pitch + 0.85 * shape * t +
          2.8 * turning + 0.35 * curl;
        const amplitude: number = 1000 * helix.radius * ease(0, 0.38, t);
        twist = amplitude * sin(phase);
        rise = amplitude * (1 - cos(phase));
      }
      const height: number = span * lift * (3.2 * arch +
        (buzz ? 0.77 : 0.44) * t) +
        rise;
      const reach: number = span * t * (1 - 0.3 * lift);
      const release: number = extra * ease(0, 50, reach);
      const fall: number = reach * reach * 0.0053 * (1 - 0.91 * release);
      const turn: number = twist + extra * 3 * sin(5 * t + 2 * wave) * t +
        span * bend * (4 * arch * (2 * t - 1) + 0.3 * t);
      const pull: number = gather * ease(0, 0.7, t);
      const out: number = height - fall - pull * deep;
      // Back to the figure's axes, from the centre of the head.
      const at: number = 3 * (points * i + k);
      positions[at] = roots.positions[3 * i]! - cx +
        0.001 * (dz * reach + out * nz + turn * lz + pull * gz);
      positions[at + 1] = roots.positions[3 * i + 1]! - cy +
        0.001 * (dy * reach + out * ny + turn * ly + pull * gy);
      positions[at + 2] = roots.positions[3 * i + 2]! - cz +
        0.001 * (dx * reach + out * nx + turn * lx + pull * gx);
      if (k > 0)
        shell.clear(positions, at, 0.00055 + 0.00225 * ease(0, 4 / 23, t));
      positions[at]! += cx;
      positions[at + 1]! += cy;
      positions[at + 2]! += cz;
      radii[points * i +
        k] =
        radius * (1 -
        0.16 * t -
        (buzz ? 0.40 : 0.76) * t * t * t * t);
    }
  }
  return { count, points, positions, radii, tones, keys };
}

/** Hair shorter than this is a buzz cut, the source's limit of three points, millimetres. */
const BUZZ: number = 8.5;
