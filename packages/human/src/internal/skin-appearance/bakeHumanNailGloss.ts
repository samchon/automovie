import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import { HUMAN_SKIN_HOLLOW_GLOSS } from "./HUMAN_SKIN_HOLLOW_GLOSS";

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
 * @reference HumanGenProc crates/body-render/src/body.wgsl at 63a1591e (MIT): that
 *   smoothstep; https://github.com/SamG-Coder/HumanGenProc
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param nail Share of nail per prepared vertex, 0 to 1.
 * @param bareRoughness Roughness of the skin at its mean height per prepared vertex.
 * @param oil Strength of the skin's reflection over that of a nail per prepared
 *   vertex, 0 to 1.
 * @param oiliness Oil of the body's skin, 0 to 1.
 * @param hollow Share of a full hollow at a place on a triangle, below zero over
 *   the skin's mean height, or null for smooth skin.
 * @param ends Share of nail at a place on a triangle that touches one, 0 to 1, or
 *   null to take it from the vertices.
 * @param lip Share of vermilion or conjunctiva at a place on a triangle, 0 to 1, or
 *   null for none. It is moist, so it reflects by `LIP` of a nail's strength at least.
 * @returns RGB bytes of the roughness and grey-alpha bytes of the strength, in
 *   row order.
 */
export function bakeHumanNailGloss(
  unwrap: Pick<IHumanSkinUnwrap, "indices" | "size" | "sources" | "uvs">,
  owners: Int32Array,
  nail: Float32Array,
  bareRoughness: Float32Array,
  oil: Float32Array,
  oiliness: number,
  hollow: ((
    triangle: number,
    weights: readonly [number, number, number],
  ) => number) | null,
  ends: ((
    triangle: number,
    weights: readonly [number, number, number],
  ) => number) | null = null,
  lip: ((triangle: number, weights: readonly [number, number, number]) => number) | null = null,
): { readonly roughness: Uint8Array; readonly strength: Uint8Array } {
  const { size, sources, indices, uvs }: typeof unwrap = unwrap;
  const roughness: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  const strength: Uint8Array = new Uint8Array(2 * owners.length).fill(255);
  for (let i: number = 0; i < owners.length; ++i) {
    const t: number = owners[i]!;
    if (t < 0) continue;
    const a: number = indices[3 * t]!;
    const b: number = indices[3 * t + 1]!;
    const c: number = indices[3 * t + 2]!;
    const sa: number = sources[a]!;
    const sb: number = sources[b]!;
    const sc: number = sources[c]!;
    const na: number = nail[sa]!;
    const nb: number = nail[sb]!;
    const nc: number = nail[sc]!;
    const oa: number = oil[sa]!;
    const ob: number = oil[sb]!;
    const oc: number = oil[sc]!;
    const ra: number = bareRoughness[sa]!;
    const rb: number = bareRoughness[sb]!;
    const rc: number = bareRoughness[sc]!;
    const bare: boolean = na === 0 && nb === 0 && nc === 0;
    if (
      hollow === null &&
      lip === null &&
      bare &&
      oa === ob &&
      ob === oc &&
      ra === rb &&
      rb === rc
    ) {
      roughness[3 * i + 1] = Math.round(255 * ra);
      strength[2 * i + 1] = Math.round(255 * oa);
      continue;
    }
    const u0: number = uvs[2 * a]!;
    const v0: number = uvs[2 * a + 1]!;
    const ux: number = uvs[2 * b]! - u0;
    const uy: number = uvs[2 * b + 1]! - v0;
    const vx: number = uvs[2 * c]! - u0;
    const vy: number = uvs[2 * c + 1]! - v0;
    const area: number = ux * vy - uy * vx;
    const px: number = (i % size + 0.5) / size - u0;
    const py: number = (Math.floor(i / size) + 0.5) / size - v0;
    const w1: number = (px * vy - py * vx) / area;
    const w2: number = (ux * py - uy * px) / area;
    const deep: number = hollow === null ? 0 : hollow(t, [1 - w1 - w2, w1, w2]);
    const moist: number = lip === null ? 0 : lip(t, [1 - w1 - w2, w1, w2]);
    const dry: number = AutoMovieGeometryMath.clamp(
      (1 - w1 - w2) * oa + w1 * ob + w2 * oc - deep * oiliness * HUMAN_SKIN_HOLLOW_GLOSS.oil,
      0,
      1,
    );
    const own: number = dry + moist * (Math.max(dry, LIP) - dry);
    const grain: number = AutoMovieGeometryMath.clamp(
      (1 - w1 - w2) * ra + w1 * rb + w2 * rc + deep * HUMAN_SKIN_HOLLOW_GLOSS.roughness,
      0,
      1,
    );
    const rough: number = grain + moist * (HUMAN_GLOSS_ROUGHNESS.lip - grain);
    if (bare) {
      roughness[3 * i + 1] = Math.round(255 * rough);
      strength[2 * i + 1] = Math.round(255 * own);
      continue;
    }
    // The smoothstep clamps a texel of the gutter, outside the triangle.
    const cover: number = ends === null
      ? smoothHumanRelief(0.24, 0.88, (1 - w1 - w2) * na + w1 * nb + w2 * nc)
      : ends(t, [1 - w1 - w2, w1, w2]);
    roughness[3 * i +
      1] =
      Math.round(255 * (rough + cover * (HUMAN_GLOSS_ROUGHNESS.nail - rough)));
    strength[2 * i + 1] = Math.round(255 * (own + cover * (1 - own)));
  }
  return { roughness, strength };
}

/** ESTIMATE: strength of the moist vermilion's reflection over a nail's. */
const LIP: number = 0.8;
