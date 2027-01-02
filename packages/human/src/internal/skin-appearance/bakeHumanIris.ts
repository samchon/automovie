import { HUMAN_GLOBE_FRONT } from "./HUMAN_GLOBE_FRONT";
import { HUMAN_SCLERA_WHITE } from "./HUMAN_SCLERA_WHITE";
import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";
import type { IHumanEyeLook } from "./IHumanEyeLook";
import { encodeHumanSrgb } from "./encodeHumanSrgb";
import { sampleHumanIris } from "./sampleHumanIris";
import { sampleHumanSclera } from "./sampleHumanSclera";

/**
 * Bake one eye into the image `unwrapHumanGlobe` lays a globe on.
 *
 * The iris and sclera generators are sampled once per pixel, so fibres and
 * vessels show at the image's own resolution instead of the globe's vertex
 * spacing. Bytes are sRGB.
 *
 * @param look Colour, fibres, ring, edge and seed of this eye.
 * @param sclera Linear albedo of the prepared eye material.
 * @param size Image edge, pixels.
 * @param globe Eyeball of the person.
 * @param tint Tissue of the white over the same image (`tintHumanSclera`).
 * @returns RGB bytes in row order.
 */
export function bakeHumanIris(
  { palette, pattern, seed }: IHumanEyeLook,
  sclera: readonly [number, number, number],
  size: number,
  { limbusRadius, pupilRadius, radial }: Pick<IHumanEyeGlobe.IDimensions, "limbusRadius" | "pupilRadius" | "radial">,
  tint: Float32Array,
): Uint8Array {
  // The front hemisphere's radius `rho` lies `HUMAN_GLOBE_FRONT rho / radial` from the centre.
  const equator: number = radial / limbusRadius;
  const scale: number = equator / (HUMAN_GLOBE_FRONT * size);
  const pupil: number = pupilRadius / limbusRadius;
  const aa: number = scale > 1e-5 ? scale : 1e-5;
  const irisMax: number = 1 + aa;
  const irisMax2: number = irisMax * irisMax;
  const outerMax: number = 1.15 * equator;
  const outerMax2: number = outerMax * outerMax;
  const invOuterSpan: number = 1 / (outerMax - equator);
  const invCanthalSpan: number = 1 / (equator - CANTHAL_START);
  const s0: number = sclera[0];
  const s1: number = sclera[1];
  const s2: number = sclera[2];
  const sw0: number = s0 * HUMAN_SCLERA_WHITE[0]!;
  const sw1: number = s1 * HUMAN_SCLERA_WHITE[1]!;
  const sw2: number = s2 * HUMAN_SCLERA_WHITE[2]!;
  const sb0: number = encodeHumanSrgb(s0);
  const sb1: number = encodeHumanSrgb(s1);
  const sb2: number = encodeHumanSrgb(s2);
  const pixels: Uint8Array = new Uint8Array(3 * size * size);
  const sample: [number, number, number, number] = [0, 0, 0, 0];
  const white: [number, number, number] = [0, 0, 0];
  const half: number = size / 2;
  for (let y: number = 0, p: number = 0; y < size; ++y) {
    const iy: number = (y + 0.5 - half) * scale;
    const iy2: number = iy * iy;
    // Lid shadow factors depend only on `iy`, so compute them once per row.
    const upperLid: number = 1 - UPPER_LID_SHADOW * smoothstep(UPPER_LID_START, UPPER_LID_END, iy);
    const lowerLid: number = 1 - LOWER_LID_SHADOW * smoothstep(LOWER_LID_START, LOWER_LID_END, iy);
    const lidShade: number = upperLid * lowerLid;
    for (let x: number = 0; x < size; ++x, p += 3) {
      const ix: number = (x + 0.5 - half) * scale;
      const r2: number = ix * ix + iy2;
      if (r2 >= irisMax2) {
        if (r2 >= outerMax2) {
          pixels[p] = sb0;
          pixels[p + 1] = sb1;
          pixels[p + 2] = sb2;
          continue;
        }
        const r: number = Math.sqrt(r2);
        let shown: number = 1;
        if (r >= outerMax) {
          pixels[p] = sb0;
          pixels[p + 1] = sb1;
          pixels[p + 2] = sb2;
          continue;
        }
        if (r > equator) {
          const ts: number = (r - equator) * invOuterSpan;
          shown = 1 - ts * ts * (3 - 2 * ts);
        }
        let limbal: number = 1;
        if (r < LIMBAL_END) {
          const tl: number = r <= 1 ? 0 : (r - 1) * INV_LIMBAL_SPAN;
          limbal = 1 - LIMBAL_SHADOW * (1 - tl * tl * (3 - 2 * tl));
        }
        let canthal: number = 1;
        if (r > CANTHAL_START) {
          if (r >= equator) canthal = 1 - CANTHAL_SHADOW;
          else {
            const tc: number = (r - CANTHAL_START) * invCanthalSpan;
            canthal = 1 - CANTHAL_SHADOW * tc * tc * (3 - 2 * tc);
          }
        }
        const shade: number = limbal * lidShade * canthal;
        if (shown === 1) {
          pixels[p] = encodeHumanSrgb(sw0 * shade * tint[p]!);
          pixels[p + 1] = encodeHumanSrgb(sw1 * shade * tint[p + 1]!);
          pixels[p + 2] = encodeHumanSrgb(sw2 * shade * tint[p + 2]!);
        } else {
          pixels[p] = encodeHumanSrgb(s0 + (sw0 * shade * tint[p]! - s0) * shown);
          pixels[p + 1] = encodeHumanSrgb(s1 + (sw1 * shade * tint[p + 1]! - s1) * shown);
          pixels[p + 2] = encodeHumanSrgb(s2 + (sw2 * shade * tint[p + 2]! - s2) * shown);
        }
        continue;
      }
      sampleHumanIris(ix, iy, scale, pupil, palette, pattern, seed, sample);
      const cover: number = sample[3];
      if (cover === 1) {
        pixels[p] = encodeHumanSrgb(sample[0] > 1 ? 1 : sample[0]);
        pixels[p + 1] = encodeHumanSrgb(sample[1] > 1 ? 1 : sample[1]);
        pixels[p + 2] = encodeHumanSrgb(sample[2] > 1 ? 1 : sample[2]);
        continue;
      }
      sampleHumanSclera(ix, iy, equator, sclera, tint, white, p);
      if (cover === 0) {
        pixels[p] = encodeHumanSrgb(white[0]);
        pixels[p + 1] = encodeHumanSrgb(white[1]);
        pixels[p + 2] = encodeHumanSrgb(white[2]);
      } else {
        const c0: number = sample[0] > 1 ? 1 : sample[0];
        const c1: number = sample[1] > 1 ? 1 : sample[1];
        const c2: number = sample[2] > 1 ? 1 : sample[2];
        pixels[p] = encodeHumanSrgb(white[0] + (c0 - white[0]) * cover);
        pixels[p + 1] = encodeHumanSrgb(white[1] + (c1 - white[1]) * cover);
        pixels[p + 2] = encodeHumanSrgb(white[2] + (c2 - white[2]) * cover);
      }
    }
  }
  return pixels;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = (x - edge0) / (edge1 - edge0);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

const LIMBAL_SHADOW: number = 0.22;
const LIMBAL_END: number = 1.12;
const INV_LIMBAL_SPAN: number = 1 / (LIMBAL_END - 1);
const UPPER_LID_SHADOW: number = 0.42;
const UPPER_LID_START: number = 0.15;
const UPPER_LID_END: number = 1.1;
const LOWER_LID_SHADOW: number = 0.1;
const LOWER_LID_START: number = -0.4;
const LOWER_LID_END: number = -1.2;
const CANTHAL_SHADOW: number = 0.16;
const CANTHAL_START: number = 1.25;
