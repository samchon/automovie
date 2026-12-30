import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import { HUMAN_LIP_EXTINCTION } from "./HUMAN_LIP_EXTINCTION";
import { HUMAN_SKIN_HOLLOW_EXTINCTION } from "./HUMAN_SKIN_HOLLOW_EXTINCTION";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanNailTexels } from "./IHumanNailTexels";
import type { IHumanPaintLayers } from "./IHumanPaintLayers";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinHeadroom } from "./IHumanSkinHeadroom";
import type { IHumanSkinMarkTint } from "./IHumanSkinMarkTint";
import type { IHumanSkinTexelRow } from "./IHumanSkinTexelRow";
import { encodeHumanSrgb } from "./encodeHumanSrgb";

/**
 * Bake the vermilion, the nails, the seeded marks and the shade of the pores into an image that
 * multiplies the skin's own colour.
 *
 * Bare skin is white. A mark lerps from white to its ratio by its filtered
 * coverage in linear light, the vermilion by its share, and overlapping fields
 * multiply. The colour of the lips is deeper in soft patches. No place takes a shade from
 * the form around it, for a renderer measures that in every pose. Pores darken it by their
 * depth, and skin between them that would turn lighter than its own colour keeps it. Bytes are sRGB. Marks that lighten
 * the skin and lighter vermilion use the room above the skin's own colour.
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param marks Marks prepared on the same triangles.
 * @param tints Colour of a full mark of each field over the skin it lies on.
 * @param lip The vermilion on the same triangles and its colour over the skin's, or null for none.
 * @param pores The hollows on the same triangles, or null for none.
 * @param headroom Rise of the base under the image, or null for none.
 * @param nails The colour of the nails on the same triangles, or null for none.
 * @param row Optional bounded per-row scratch shared with sibling row-ordered passes.
 * @param drive Optional row-driver callback that invokes each row `0 .. size - 1`
 *   in lockstep with sibling passes.
 * @param ink Optional absolute albedo over white for painted skin.
 * @returns RGB bytes in row order.
 */
export function bakeHumanSkinMarks(
  unwrap: IHumanSkinUnwrap,
  owners: Int32Array,
  marks: Pick<IHumanSkinMarks, "sample"> & Partial<Pick<IHumanSkinMarks, "hasMarks">>,
  tints: readonly IHumanSkinMarkTint[],
  lip: (IHumanLipTexels & { readonly ratio: readonly [number, number, number] }) | null = null,
  pores: IHumanPoreTexels | null = null,
  headroom: IHumanSkinHeadroom | null = null,
  nails: IHumanNailTexels | null = null,
  row?: IHumanSkinTexelRow,
  drive?: (bakeRow: (y: number) => void) => void,
  ink?: IHumanPaintLayers["ink"],
): Uint8Array {
  const { size, indices, uvs }: IHumanSkinUnwrap = unwrap;
  const pixels: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  if (headroom !== null && !headroom.touches) {
    const bare: number[] = headroom.full.map((rise: number): number =>
      encodeHumanSrgb(1 / rise),
    );
    for (let i: number = 0; i < pixels.length; ++i) pixels[i] = bare[i % 3]!;
  }
  const count: number = tints.length;
  const cover: Float64Array = new Float64Array(count);
  // What a full mark takes from each channel; below zero, what it adds.
  const taken: Float64Array = Float64Array.from(
    tints.flatMap(({ ratio }: IHumanSkinMarkTint): readonly number[] => ratio),
    (ratio: number): number => 1 - ratio,
  );
  const weights: [number, number, number] = [0, 0, 0];
  const rise: [number, number, number] = [1, 1, 1];
  const local: [number, number, number] = [1, 1, 1];
  // A thin epidermis can leave a lip lighter than the surrounding skin.
  // Compose in linear light before the image divides out the raised base.
  const vermilion0: number = lip?.ratio[0] ?? 1;
  const vermilion1: number = lip?.ratio[1] ?? 1;
  const vermilion2: number = lip?.ratio[2] ?? 1;
  const hasMarks: ((triangle: number) => boolean) | undefined = marks.hasMarks;
  const rowFlags: Uint8Array | undefined = row?.flags;
  const rowW0: Float64Array | undefined = row?.w0;
  const rowW1: Float64Array | undefined = row?.w1;
  const rowW2: Float64Array | undefined = row?.w2;
  const lipExt0: number = HUMAN_LIP_EXTINCTION[0];
  const lipExt1: number = HUMAN_LIP_EXTINCTION[1];
  const lipExt2: number = HUMAN_LIP_EXTINCTION[2];
  const hollow0: number = HUMAN_SKIN_HOLLOW_EXTINCTION[0]!;
  const hollow1: number = HUMAN_SKIN_HOLLOW_EXTINCTION[1]!;
  const hollow2: number = HUMAN_SKIN_HOLLOW_EXTINCTION[2]!;
  let lastT: number = -1;
  let lastMarked: boolean = false;
  let lastLipped: boolean = false;
  let lastPored: boolean = false;
  let lastNailed: boolean = false;
  let room: IHumanSkinHeadroom | null = headroom;
  let uvReady: boolean = false;
  let u0: number = 0;
  let v0: number = 0;
  let ux: number = 0;
  let uy: number = 0;
  let vx: number = 0;
  let vy: number = 0;
  let area: number = 1;

  const bakeRow = (y: number): void => {
    const vTex: number = (y + 0.5) / size;
    for (let x: number = 0, i: number = y * size; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0) continue;
      if (t !== lastT) {
        lastT = t;
        lastMarked = hasMarks === undefined || hasMarks(t);
        lastLipped = lip !== null && lip.triangles[t] === 1;
        lastPored = pores !== null && pores.triangles[t] === 1;
        lastNailed = nails !== null && nails.triangles[t] === 1;
        if (headroom?.touches) {
          room = headroom.touches(t) ? headroom : null;
          if (room === null) rise.fill(1);
        }
        uvReady = false;
      }
      if (
        !lastMarked &&
        !lastLipped &&
        !lastPored &&
        !lastNailed &&
        room === null &&
        ink === undefined
      )
        continue;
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
          const a: number = 2 * indices[tri]!;
          const b: number = 2 * indices[tri + 1]!;
          const c: number = 2 * indices[tri + 2]!;
          u0 = uvs[a]!;
          v0 = uvs[a + 1]!;
          ux = uvs[b]! - u0;
          uy = uvs[b + 1]! - v0;
          vx = uvs[c]! - u0;
          vy = uvs[c + 1]! - v0;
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
      let red0: number = 1;
      let green0: number = 1;
      let blue0: number = 1;
      let touched: boolean = room !== null || ink !== undefined;
      weights[0] = w0;
      weights[1] = w1;
      weights[2] = w2;
      if (lastMarked) {
        marks.sample(t, w0, w1, w2, cover);
        for (let f: number = 0; f < count; ++f) {
          const share: number = cover[f]!;
          if (share === 0) continue;
          touched = true;
          const region: IHumanSkinMarkTint["local"] = tints[f]!.local;
          if (region !== null && region.triangles[t] === 1) {
            region.read(t, weights, local);
            red0 *= 1 - share * (1 - local[0]);
            green0 *= 1 - share * (1 - local[1]);
            blue0 *= 1 - share * (1 - local[2]);
            continue;
          }
          red0 *= 1 - share * taken[3 * f]!;
          green0 *= 1 - share * taken[3 * f + 1]!;
          blue0 *= 1 - share * taken[3 * f + 2]!;
        }
      }
      if (lastNailed) {
        nails!.read(t, weights, local);
        touched = true;
        red0 *= local[0];
        green0 *= local[1];
        blue0 *= local[2];
      }
      const red: number = lastLipped
        ? row !== undefined
          ? row.readLip(x, t, weights, lip!)
          : lip!.weigh(t, weights)
        : 0;
      const deep: number = lastPored
        ? row !== undefined
          ? row.readPore(x, t, weights, red, pores!)
          : pores!.depth(t, weights, red)
        : 0;
      if (!touched && red === 0 && deep <= 0) continue;
      if (red > 0) {
        const pigment: number = lip!.detail(t, weights)[1];
        const shade: number = -red * pigment;
        red0 *=
          (1 -
          red * (1 -
          vermilion0)) * (shade === 0 ? 1 : AutoMovieGeometryMath.exp(shade * lipExt0));
        green0 *=
          (1 -
          red * (1 -
          vermilion1)) * (shade === 0 ? 1 : AutoMovieGeometryMath.exp(shade * lipExt1));
        blue0 *=
          (1 -
          red * (1 -
          vermilion2)) * (shade === 0 ? 1 : AutoMovieGeometryMath.exp(shade * lipExt2));
      }
      if (deep !== 0) {
        red0 *= AutoMovieGeometryMath.exp(-deep * hollow0);
        green0 *= AutoMovieGeometryMath.exp(-deep * hollow1);
        blue0 *= AutoMovieGeometryMath.exp(-deep * hollow2);
      }
      if (room !== null) room.read(t, weights, rise);
      if (ink) {
        local[0] = red0;
        local[1] = green0;
        local[2] = blue0;
        ink.apply(t, weights, local);
        red0 = local[0];
        green0 = local[1];
        blue0 = local[2];
      }
      const base: number = 3 * i;
      pixels[base] = encodeHumanSrgb(red0 / rise[0]);
      pixels[base + 1] = encodeHumanSrgb(green0 / rise[1]);
      pixels[base + 2] = encodeHumanSrgb(blue0 / rise[2]);
    }
  };

  if (drive !== undefined) drive(bakeRow);
  else for (let y: number = 0; y < size; ++y) bakeRow(y);
  return pixels;
}
