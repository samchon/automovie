import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import { HUMAN_SKIN_HOLLOW_GLOSS } from "./HUMAN_SKIN_HOLLOW_GLOSS";
import type { IHumanSkinTexelRow } from "./IHumanSkinTexelRow";

/**
 * Bake the gloss of the skin and its nails into two images over the skin's material.
 *
 * One holds the roughness in green. The other holds the strength of the
 * reflection in alpha, so that skin reflects by its oil and a nail in full. A
 * hollow of the skin holds less oil and is rougher. A
 * nail's share of a texel is read from `ends`, or interpolated over its triangle and turned into
 * cover by a smoothstep from 0.24 to 0.88. The other channels are one. Bytes
 * are linear.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): that smoothstep
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param nail Share of nail per prepared vertex, 0 to 1.
 * @param bareRoughness Roughness per vertex, or null when only the strength changed.
 * @param oil Strength of the skin's reflection over that of a nail per prepared
 *   vertex, 0 to 1.
 * @param oiliness Oil of the body's skin, 0 to 1.
 * @param hollow Share of a full hollow at a place on a triangle, below zero over
 *   the skin's mean height, or null for smooth skin.
 * @param ends Share of nail at a place on a triangle that touches one, 0 to 1, or
 *   null to take it from the vertices.
 * @param lip Share of vermilion or conjunctiva at a place on a triangle, 0 to 1, or
 *   null for none. It is moist, so it reflects by `LIP` of a nail's strength at least.
 * @param row Optional bounded per-row scratch shared with sibling row-ordered passes.
 * @param drive Optional row-driver callback that invokes each row `0 .. size - 1`
 *   in lockstep with sibling passes.
 * @returns RGB bytes of the roughness and grey-alpha bytes of the strength, in
 *   row order.
 */
export function bakeHumanNailGloss(
  unwrap: Pick<IHumanSkinUnwrap, "indices" | "size" | "sources" | "uvs">,
  owners: Int32Array,
  nail: Float32Array,
  bareRoughness: Float32Array | null,
  oil: Float32Array,
  oiliness: number,
  hollow: ((
    triangle: number,
    weights: readonly [number, number, number],
    column: number,
  ) => number) | null,
  ends: ((
    triangle: number,
    weights: readonly [number, number, number],
  ) => number) | null = null,
  lip: ((
    triangle: number,
    weights: readonly [number, number, number],
    column: number,
  ) => number) | null = null,
  row?: IHumanSkinTexelRow,
  drive?: (bakeRow: (y: number) => void) => void,
): { readonly roughness: Uint8Array | null; readonly strength: Uint8Array } {
  const { size, sources, indices, uvs }: typeof unwrap = unwrap;
  const roughness: Uint8Array | null = bareRoughness && new Uint8Array(3 * owners.length).fill(255);
  const strength: Uint8Array = new Uint8Array(2 * owners.length).fill(255);
  const weights: [number, number, number] = [0, 0, 0];
  const rowFlags: Uint8Array | undefined = row?.flags;
  const rowW0: Float64Array | undefined = row?.w0;
  const rowW1: Float64Array | undefined = row?.w1;
  const rowW2: Float64Array | undefined = row?.w2;
  const hollowOil: number = oiliness * HUMAN_SKIN_HOLLOW_GLOSS.oil;
  const hollowRough: number = HUMAN_SKIN_HOLLOW_GLOSS.roughness;
  const plainPass: boolean = hollow === null && lip === null;

  let lastT: number = -1;
  let na: number = 0;
  let nb: number = 0;
  let nc: number = 0;
  let oa: number = 0;
  let ob: number = 0;
  let oc: number = 0;
  let ra: number = 0;
  let rb: number = 0;
  let rc: number = 0;
  let bare: boolean = false;
  let constant: boolean = false;
  let constantRough: number = 255;
  let constantOil: number = 255;
  let u0: number = 0;
  let v0: number = 0;
  let ux: number = 0;
  let uy: number = 0;
  let vx: number = 0;
  let vy: number = 0;
  let area: number = 1;
  let uvReady: boolean = false;

  const bakeRow = (y: number): void => {
    const vTex: number = (y + 0.5) / size;
    for (let x: number = 0, i: number = y * size; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0) continue;
      if (t !== lastT) {
        lastT = t;
        const tri: number = 3 * t;
        const a: number = indices[tri]!;
        const b: number = indices[tri + 1]!;
        const c: number = indices[tri + 2]!;
        const sa: number = sources[a]!;
        const sb: number = sources[b]!;
        const sc: number = sources[c]!;
        na = nail[sa]!;
        nb = nail[sb]!;
        nc = nail[sc]!;
        oa = oil[sa]!;
        ob = oil[sb]!;
        oc = oil[sc]!;
        if (bareRoughness) {
          ra = bareRoughness[sa]!;
          rb = bareRoughness[sb]!;
          rc = bareRoughness[sc]!;
        }
        bare = na === 0 && nb === 0 && nc === 0;
        constant =
          plainPass && bare && oa === ob && ob === oc && ra === rb && rb === rc;
        if (constant) {
          if (roughness) constantRough = Math.round(255 * ra);
          constantOil = Math.round(255 * oa);
        }
        uvReady = false;
      }
      if (constant) {
        if (roughness) roughness[3 * i + 1] = constantRough;
        strength[2 * i + 1] = constantOil;
        continue;
      }
      let w0: number;
      let w1: number;
      let w2: number;
      if (rowFlags !== undefined && (rowFlags[x]! & 1) !== 0) {
        w0 = rowW0![x]!;
        w1 = rowW1![x]!;
        w2 = rowW2![x]!;
      } else {
        if (!uvReady) {
          const tri: number = 3 * t;
          const a2: number = 2 * indices[tri]!;
          const b2: number = 2 * indices[tri + 1]!;
          const c2: number = 2 * indices[tri + 2]!;
          u0 = uvs[a2]!;
          v0 = uvs[a2 + 1]!;
          ux = uvs[b2]! - u0;
          uy = uvs[b2 + 1]! - v0;
          vx = uvs[c2]! - u0;
          vy = uvs[c2 + 1]! - v0;
          area = ux * vy - uy * vx;
          uvReady = true;
        }
        const px: number = (x + 0.5) / size - u0;
        const py: number = vTex - v0;
        w1 = (px * vy - py * vx) / area;
        w2 = (ux * py - uy * px) / area;
        w0 = 1 - w1 - w2;
        if (rowFlags !== undefined) {
          rowW0![x] = w0;
          rowW1![x] = w1;
          rowW2![x] = w2;
          rowFlags[x] = rowFlags[x]! | 1;
        }
      }
      weights[0] = w0;
      weights[1] = w1;
      weights[2] = w2;
      const deep: number = hollow === null ? 0 : hollow(t, weights, x);
      const moist: number = lip === null ? 0 : lip(t, weights, x);
      const dry: number = AutoMovieGeometryMath.clamp(
        w0 * oa + w1 * ob + w2 * oc - deep * hollowOil,
        0,
        1,
      );
      const own: number = dry + moist * (Math.max(dry, LIP) - dry);
      let rough: number = 0;
      if (roughness) {
        const grain: number = AutoMovieGeometryMath.clamp(
          w0 * ra + w1 * rb + w2 * rc + deep * hollowRough,
          0,
          1,
        );
        rough = grain + moist * (HUMAN_GLOSS_ROUGHNESS.lip - grain);
      }
      if (bare) {
        if (roughness) roughness[3 * i + 1] = Math.round(255 * rough);
        strength[2 * i + 1] = Math.round(255 * own);
        continue;
      }
      // The smoothstep clamps a texel of the gutter, outside the triangle.
      const cover: number = ends === null
        ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.24, 0.88, w0 * na + w1 * nb + w2 * nc)
        : ends(t, weights);
      if (roughness)
        roughness[3 * i + 1] = Math.round(255 * (rough + cover * (HUMAN_GLOSS_ROUGHNESS.nail - rough)));
      strength[2 * i + 1] = Math.round(255 * (own + cover * (1 - own)));
    }
  };

  if (drive !== undefined) drive(bakeRow);
  else for (let y: number = 0; y < size; ++y) bakeRow(y);
  return { roughness, strength };
}

/** ESTIMATE: strength of the moist vermilion's reflection over a nail's. */
const LIP: number = 0.8;
