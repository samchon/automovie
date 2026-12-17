import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";
import { independentHumanRandomBits } from "./independentHumanRandomBits";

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
export function nextHumanRandomSeed(
  state: IHumanRandomSeedsState,
): IHumanRandomDrawn {
  const lower: number = 1;
  const upper: number = 1000000000;
  const rp: number = upper - lower + 1;

  // w: the bits the range needs, one more where it is not a power of two.
  const dt: number = 32;
  let w: number = dt - Math.clz32(rp) - 1;
  if ((rp & (0xffffffff >>> (dt - w))) !== 0) ++w;
  let u: IHumanRandomDrawn = independentHumanRandomBits(state, w);
  while (u.value >= rp) u = independentHumanRandomBits(u.state, w);
  return { value: u.value + lower, state: u.state };
}
