import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

/*
 * The next local seed of OMPL's seed generator (`RNGSeedGenerator::nextSeed`,
 * github.com/ompl/ompl src/ompl/util/src/RandomNumbers.cpp at commit
 * 340bd214be6e87fe758a75e04203d665429b020f, BSD-3-Clause, Copyright (c) 2008,
 * Willow Garage, Inc.): a uniform integer on [1, 1000000000] by libc++'s
 * `uniform_int_distribution` over the `std::ranlux24_base` engine, ported from
 * libc++ (github.com/llvm/llvm-project
 * libcxx/include/__random/subtract_with_carry_engine.h, `operator()`, and
 * libcxx/include/__random/uniform_int_distribution.h,
 * `__independent_bits_engine` and `uniform_int_distribution::operator()`, at
 * commit 93b1f81e03ef4c717a9d222b46f78c38bcff0a3f, Apache-2.0 WITH
 * LLVM-exception).
 * Parameter state: The generator (`createHumanRandomSeeds`).
 * Returns: The seed, and the generator advanced.
 */
export function nextHumanRandomSeed(state: IHumanRandomSeedsState): IDrawn {
  const lower: number = 1;
  const upper: number = 1000000000;
  const rp: number = upper - lower + 1;

  // w: the bits the range needs, one more where it is not a power of two.
  const dt: number = 32;
  let w: number = dt - Math.clz32(rp) - 1;
  if ((rp & (0xffffffff >>> (dt - w))) !== 0) ++w;
  let u: IDrawn = independentBits(state, w);
  while (u.value >= rp) u = independentBits(u.state, w);
  return { value: u.value + lower, state: u.state };
}

/**
 * The engine's range, 2^24 (`w` = 24 bits).
 */
const TWO24: number = 16777216;

/**
 * Libc++'s `__independent_bits_engine` over the engine (its range 2^24) for a
 * 32-bit result of `w` bits: `n` draws of `w0` bits each (the last `n - n0`
 * of `w0 + 1`), each draw rejected above the largest multiple of its width.
 */
function independentBits(state: IHumanRandomSeedsState, w: number): IDrawn {
  const rRange: number = TWO24;
  const m: number = 24;
  const wdt: number = 32;
  let n: number = Math.floor(w / m) + (w % m !== 0 ? 1 : 0);
  let w0: number = Math.floor(w / n);
  let y0: number = w0 < wdt ? Math.floor(rRange / 2 ** w0) * 2 ** w0 : 0;
  if (rRange - y0 > Math.floor(y0 / n)) {
    ++n;
    w0 = Math.floor(w / n);
    y0 = w0 < wdt ? Math.floor(rRange / 2 ** w0) * 2 ** w0 : 0;
  }
  const n0: number = n - (w % n);
  const y1: number =
    w0 < wdt - 1 ? Math.floor(rRange / 2 ** (w0 + 1)) * 2 ** (w0 + 1) : 0;
  const mask0: number = w0 > 0 ? 2 ** w0 - 1 : 0;
  const mask1: number = 2 ** (w0 + 1) - 1;
  let at: IHumanRandomSeedsState = state;
  let sp: number = 0;
  for (let k: number = 0; k < n0; ++k) {
    const u: IDrawn = drawBelow(at, y0);
    at = u.state;
    sp = sp * 2 ** w0 + (u.value & mask0);
  }
  for (let k: number = n0; k < n; ++k) {
    const u: IDrawn = drawBelow(at, y1);
    at = u.state;
    sp = sp * 2 ** (w0 + 1) + (u.value & mask1);
  }
  return { value: sp % 2 ** 32, state: at };
}

/**
 * The engine's next word below a limit.
 */
function drawBelow(state: IHumanRandomSeedsState, limit: number): IDrawn {
  let u: IDrawn = draw(state);
  while (u.value >= limit) u = draw(u.state);
  return u;
}

/**
 * The engine's next word (`subtract_with_carry_engine::operator()`), its long
 * lag `r` 24 and short lag `s` 10.
 */
function draw(state: IHumanRandomSeedsState): IDrawn {
  const r: number = 24;
  const s: number = 10;
  const x: readonly number[] = state.words;
  const xs: number = x[(state.index + (r - s)) % r]!;
  const xr: number = x[state.index]!;
  const carry: number =
    state.carry === 0 ? (xs < xr ? 1 : 0) : xs !== 0 ? (xs <= xr ? 1 : 0) : 1;
  const value: number = (((xs - xr - state.carry) % TWO24) + TWO24) % TWO24;
  return {
    value,
    state: {
      ...state,
      words: x.map((word: number, i: number): number =>
        i === state.index ? value : word,
      ),
      carry,
      index: (state.index + 1) % r,
    },
  };
}

/**
 * A drawn number, and the generator advanced.
 */
interface IDrawn {
  value: number;
  state: IHumanRandomSeedsState;
}
