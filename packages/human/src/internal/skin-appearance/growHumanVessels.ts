import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";

/**
 * Grow the vessels of the white of an eye over an image centred on its iris.
 *
 * Each starts beside the equator and wanders toward the iris, splits into thinner ones
 * and fades out. Those at the surface are fine and winding, and some of them curl along
 * the border of the iris. Fewer and broader ones lie blurred beneath.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the growth of the vessels, ported
 *
 * @param size Image edge, pixels.
 * @param scale Iris radii per pixel.
 * @returns Strength of the surface vessels and of those beneath, zero to 255, two bytes per pixel.
 */
export function growHumanVessels(size: number, scale: number): Uint8Array {
  const pixels: number = 1 / (scale * LIMBUS);
  const out: Uint8Array = new Uint8Array(2 * size * size);
  let state: number = SEED;
  const rand = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const stroke = (x: number, y: number, width: number, strength: number, deep: boolean): void => {
    const u: number = x * pixels + size / 2 - 0.5;
    const v: number = y * pixels + size / 2 - 0.5;
    const radius: number = width * pixels + (deep ? 1.22 : 0.47);
    const extent: number = Math.ceil(1.85 * radius);
    for (let j: number = Math.max(0, Math.floor(v) - extent); j <= Math.min(size - 1, Math.ceil(v) + extent); ++j)
      for (let i: number = Math.max(0, Math.floor(u) - extent); i <= Math.min(size - 1, Math.ceil(u) + extent); ++i) {
        const at: number = 2 * (j * size + i) + Number(deep);
        out[at] = Math.max(
          out[at]!, Math.round(strength * Math.exp(-((i - u) ** 2 + (j - v) ** 2) / (radius * radius))),
        );
      }
  };
  const grow = (
    x: number, y: number, angle: number, width: number, limit: number, level: number, deep: boolean,
  ): void => {
    const phase: number = 2 * Math.PI * rand();
    const sway: number = deep ? 0.12 : 0.38;
    let drift: number = 0;
    let fork: number = 0.48 + rand();
    let heading: number = angle;
    for (let d: number = 0; d < limit; d += STEP) {
      const distance: number = Math.hypot(x, y);
      if (distance < 6.21 || distance > 14.5) break;
      const fade: number = 1 - d / limit;
      const taper: number = (0.46 + 0.54 * fade) * smoothHumanRelief(0, 0.24, fade);
      const alpha: number = (deep ? 65 : 174) * taper * Math.min(1, width / 0.025);
      stroke(x, y, width * taper, alpha, deep);
      if (!deep && distance < 6.75 && fade > 0.1) {
        const sign: number = rand() < 0.5 ? -1 : 1;
        for (let k: number = 0; k < 33; ++k) {
          heading += 0.085 * sign;
          x += 0.021 * Math.cos(heading);
          y += 0.021 * Math.sin(heading);
          stroke(x, y, 0.78 * width * taper, alpha * (1 - k / 33), false);
        }
        break;
      }
      drift = 0.86 * drift + (rand() - 0.5) * sway * 0.16;
      heading += drift + 0.075 * (angle - heading) + sway * 0.043 * Math.sin(7 * d + phase);
      x += STEP * Math.cos(heading);
      y += STEP * Math.sin(heading);
      if (level > 0 && d > fork && fade > 0.19) {
        const side: number = (rand() < 0.5 ? -1 : 1) * (0.29 + 0.72 * rand());
        grow(x, y, heading + side, 0.62 * width, (limit - d) * (0.46 + 0.6 * rand()), level - 1, deep);
        fork = d + 0.75 + 1.75 * rand();
      }
    }
  };
  for (const deep of [true, false]) {
    const count: number = deep ? 21 : 48;
    for (let i: number = 0; i < count; ++i) {
      const a: number = (2 * Math.PI * (i + rand())) / count;
      const r: number = 11.75 + 1.75 * rand();
      const width: number = deep ? 0.059 + 0.031 * rand() : 0.019 + 0.024 * rand();
      const angle: number = a + Math.PI + 0.61 * (rand() - 0.5);
      grow(r * Math.cos(a), r * Math.sin(a), angle, width, 4 + 5 * rand(), deep ? 1 : 2, deep);
    }
  }
  return out;
}

/** Radius of the iris that the lengths of the growth belong to, millimetres. */
const LIMBUS: number = 6.04;

/** Way between two dabs of a vessel, millimetres. */
const STEP: number = 0.032;

/** Seed of the pattern, which both globes share. */
const SEED: number = 7891;
