import type { IHumanCardStrand } from "./IHumanCardStrand";

/**
 * Lay out the strands of any-hair's body card, back to front.
 *
 * Ported from `make_strands`, `hash` and `random` in any-hair's
 * native/src/card_geometry.cpp at 9279ff132f (Apache-2.0, Copyright 2026 DSH
 * Studio), for tile 2: the tile its `fit` gives a body card at least 9 mm wide.
 * The tile holds 236 strands in 7 clumps. Its flyaways belong to tiles 4 and 5
 * alone. The source's strand number only fills an output channel this package
 * does not write. The last two draws instead feed `is_white_fiber` and
 * `jitter_col` of `generate_procedural_groom` in CharBaby's
 * src/charbaby/hair/procedural_corpus.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors), which takes one uniform draw for each per strand.
 */
export function listHumanCardStrands(): IHumanCardStrand[] {
  return Array.from({ length: COUNT }, (_: unknown, i: number): IHumanCardStrand => {
    const key: number = hash(SEED ^ Math.imul(TILE + 1, 0x9e3779b9) ^ i);
    function random(k: number): number {
      return (hash(key + Math.imul(k, 0xc2b2ae35)) >>> 8) / 16777216;
    }
    const offset: number = (i + 0.12 + 0.75 * random(0)) / COUNT;
    const middle: number = (Math.floor(offset * CLUMPS) + 0.5) / CLUMPS;
    const centre: number = offset + (middle - offset) * (0.18 + 0.45 * random(1));
    return {
      offset,
      target: 0.5 + (centre - 0.5) * (0.74 - 0.052 * TILE),
      width: (0.53 + 1.16 * random(2)) * 0.0035,
      root: 0.097 * random(3) * random(3),
      tip: 1 - (0.06 + 0.025 * TILE) * random(4) * random(4),
      amplitude: 0.002 + 0.008 * random(5),
      phase: 2 * Math.PI * random(6),
      wave: 2 * Math.PI * (0.33 + 0.8 * random(7)),
      shade: 0.28 + 0.59 * random(8),
      depth: random(9),
      pigment: random(10),
      tone: 0.86 + 0.28 * random(11),
    };
  }).sort((a: IHumanCardStrand, b: IHumanCardStrand): number => a.depth - b.depth);
}

const TILE: number = 2;

const COUNT: number = 236;

const CLUMPS: number = 7;

/** `CardConfig.seed` in any-hair's addon/any_hair/core/card_setup.py. */
const SEED: number = 519201;

/** The source's 32-bit mixer. */
function hash(value: number): number {
  let x: number = value >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
