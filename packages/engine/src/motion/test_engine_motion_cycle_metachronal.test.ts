import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type { IAutoMovieMotionCycle } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A metachronal wave times each foot's touchdown from the hind pair forward:
 * pair `i` of `n` lands `(n - 1 - i) lag` into the stride and its right foot
 * `opposition` after its left.
 *
 * Scenarios:
 *
 * 1. Two pairs with lag and opposition of 0.5 give Cheetah's trot.
 *    The offsets come from Cheetah-Software c71c5a138d3e,
 *    `user/MIT_Controller/Controllers/convexMPC/ConvexMPCLocomotion.cpp`.
 * 2. Two pairs with a lag of 0.5 and an opposition of 0.7 give its walk, offsets
 *    (0, 3, 5, 8) / 10 for FR, FL, HR, HL, shifted by its hind left's 0.8.
 * 3. Three pairs with a lag and an opposition of 0.5 and a duty of 0.5 form the
 *    tripod: exactly three feet stand at every sampled share of the stride,
 *    front left, middle right and hind left together.
 * 4. A pair with no foot is skipped in the output only when the other side is
 *    given; a bare pair, no pairs, a duty of 0 or 1 and a lag or opposition of
 *    1 are refused on their axes.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Builds footfalls through the public owner and compares them to published quadruped tables and to the planted count of a tripod; a wrong wave direction, side offset or duty is caught.
 * @evidence contracts/development/testing.md#independent-expectations The quadruped offsets are Cheetah-Software's integer tables over ten segments, and the tripod's three planted feet follow from Wilson 1966.
 * @evidence contracts/development/common.md#meaningful-documentation Names the gaits, the tables and the refusals checked.
 */
export function test_engine_motion_cycle_metachronal(): void {
  const findings: string[] = [];
  function footfalls(
    props: AutoMovieEngineMotionCycle.IMetachronal,
  ): IAutoMovieMotionCycle.IFootfall[] {
    const result: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
      AutoMovieEngineMotionCycle.metachronal(props);
    if (result.success === false) {
      findings.push(`refused ${result.type} on ${result.axis}`);
      return [];
    }
    return result.value;
  }
  function expect(
    got: IAutoMovieMotionCycle.IFootfall[],
    expected: readonly (readonly [effector: string, touchdown: number])[],
    duty: number,
    what: string,
  ): void {
    if (got.length !== expected.length)
      findings.push(`${what}: wrong foot count`);
    for (const [index, [effector, touchdown]] of expected.entries()) {
      const foot: IAutoMovieMotionCycle.IFootfall | undefined = got[index];
      if (
        foot?.effector !== effector ||
        !nclose(foot.touchdown, touchdown, 1e-12) ||
        foot.duty !== duty
      )
        findings.push(`${what}: wrong footfall at index ${index}`);
    }
  }

  // 1. Cheetah's trot.
  const quadruped: AutoMovieEngineMotionCycle.IMetachronalPair[] = [
    { left: "FL", right: "FR" },
    { left: "HL", right: "HR" },
  ];
  expect(
    footfalls({ pairs: quadruped, duty: 0.5, lag: 0.5 }),
    [
      ["FL", 0.5],
      ["FR", 0],
      ["HL", 0],
      ["HR", 0.5],
    ],
    0.5,
    "trot",
  );

  // 2. Cheetah's walk, (0, 3, 5, 8) / 10 less 0.8 modulo 1.
  expect(
    footfalls({ pairs: quadruped, duty: 0.5, lag: 0.5, opposition: 0.7 }),
    [
      ["FL", 0.5],
      ["FR", 0.2],
      ["HL", 0],
      ["HR", 0.7],
    ],
    0.5,
    "walk",
  );

  // 3. The hexapod tripod.
  const tripod: IAutoMovieMotionCycle.IFootfall[] = footfalls({
    pairs: [
      { left: "L1", right: "R1" },
      { left: "L2", right: "R2" },
      { left: "L3", right: "R3" },
    ],
    duty: 0.5,
    lag: 0.5,
  });
  expect(
    tripod,
    [
      ["L1", 0],
      ["R1", 0.5],
      ["L2", 0.5],
      ["R2", 0],
      ["L3", 0],
      ["R3", 0.5],
    ],
    0.5,
    "tripod",
  );
  for (const ratio of [0, 0.25, 0.5, 0.75]) {
    const planted: number = tripod.filter(
      (f: IAutoMovieMotionCycle.IFootfall): boolean =>
        (ratio - f.touchdown + 1) % 1 < f.duty,
    ).length;
    if (planted !== 3) findings.push(`tripod at ${ratio}: ${planted} planted`);
  }

  // 4. One-sided pairs and refusals.
  expect(
    footfalls({ pairs: [{ left: "L" }, { right: "R" }], duty: 0.6, lag: 0.25 }),
    [
      ["L", 0.25],
      ["R", 0.5],
    ],
    0.6,
    "one-sided pairs",
  );
  function refused(
    props: AutoMovieEngineMotionCycle.IMetachronal,
    axis: string,
    type: AutoMovieEngineMotionCycle.MetachronalRefusal,
    value: number,
    minimum: number,
    maximum: number | null,
    unit: string,
  ): void {
    const result: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
      AutoMovieEngineMotionCycle.metachronal(props);
    if (
      result.success ||
      result.axis !== axis ||
      result.type !== type ||
      result.value !== value ||
      result.feasible?.minimum !== minimum ||
      result.feasible?.maximum !== maximum ||
      result.feasible?.unit !== unit
    )
      findings.push(`wrong refusal for ${axis} at ${value}`);
  }
  refused(
    { pairs: [], duty: 0.5, lag: 0.5 },
    "pairs",
    "pairs",
    0,
    1,
    null,
    "pairs",
  );
  refused(
    { pairs: [{ left: "L" }, {}], duty: 0.5, lag: 0.5 },
    "pairs[1]",
    "pairs",
    0,
    1,
    2,
    "feet",
  );
  refused(
    { pairs: quadruped, duty: 0, lag: 0.5 },
    "duty",
    "duty",
    0,
    0,
    1,
    "stride",
  );
  refused(
    { pairs: quadruped, duty: 1, lag: 0.5 },
    "duty",
    "duty",
    1,
    0,
    1,
    "stride",
  );
  refused(
    { pairs: quadruped, duty: 0.5, lag: 1 },
    "lag",
    "lag",
    1,
    0,
    1,
    "stride",
  );
  refused(
    { pairs: quadruped, duty: 0.5, lag: 0.5, opposition: 1 },
    "opposition",
    "lag",
    1,
    0,
    1,
    "stride",
  );

  TestValidator.equals("metachronal findings", findings, []);
}
