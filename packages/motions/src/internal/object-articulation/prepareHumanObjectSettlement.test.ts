import { nclose } from "@automovie/config";
import type { IAutoMovieMotionError, IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingPerformanceState } from "../test/motions/actingPerformanceState";
import { drivenDoorState } from "../test/motions/drivenDoorState";
import { preparedCurve } from "../test/motions/preparedCurve";

import { prepareHumanObjectSettlement } from "./prepareHumanObjectSettlement";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("prepareHumanObjectSettlement", () => {
  test("installs settled travel across sequential writers and refuses overlapping drives or out-of-range articulation", async () => {
    const { self: sequential } = await drivenDoorState([
      {
        start: 0,
        end: 1.0,
        duration: 1.0,
        drives: [
          {
            prop: "door",
            articulation: "hinge",
            travel: preparedCurve.line(1.0, [0], [60]),
          },
        ],
      },
      {
        start: 1.0,
        end: 2.0,
        duration: 1.0,
        drives: [
          {
            prop: "door",
            articulation: "hinge",
            travel: preparedCurve.line(1.0, [60], [30]),
          },
        ],
      },
    ]);
    const propState = sequential.props[0]!;
    const apply: () => void = requireMotionValue(prepareHumanObjectSettlement(sequential));
    apply();
    assert.ok(nclose(propState.travel(0.5)!.hinge!, 30, 1e-12));
    assert.ok(nclose(propState.travel(1.5)!.hinge!, 45, 1e-12));

    const { self: overlapping } = await drivenDoorState([
      {
        start: 0,
        end: 1.0,
        duration: 1.0,
        drives: [
          {
            prop: "door",
            articulation: "hinge",
            travel: preparedCurve.line(1.0, [0], [60]),
          },
        ],
      },
      {
        start: 0.8,
        end: 2.0,
        duration: 1.2,
        drives: [
          {
            prop: "door",
            articulation: "hinge",
            travel: preparedCurve.line(1.2, [60], [36]),
          },
        ],
      },
    ]);
    const overlappingError: ReturnType<typeof readMotionFinding> =
      readMotionFinding(prepareHumanObjectSettlement({ ...overlapping, diagnostics: undefined }));
    assert.equal(overlappingError.kind, "cut");
    assert.equal(overlappingError.axis, "drives");

    const { self: outOfRange } = await drivenDoorState([
      {
        start: 0,
        end: 1.0,
        duration: 1.0,
        drives: [
          {
            prop: "door",
            articulation: "hinge",
            travel: preparedCurve.line(1.0, [0], [120]),
          },
        ],
      },
    ]);
    const outOfRangeError: ReturnType<typeof readMotionFinding> =
      readMotionFinding(prepareHumanObjectSettlement({ ...outOfRange, diagnostics: undefined }));
    assert.equal(outOfRangeError.kind, "parameter");
    assert.equal(outOfRangeError.axis, "drives");
  });

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Settle three actual articulated props with a distinct failed drive for each of two props.
   * @evidence contracts/development/testing.md#independent-expectations The overlapping writer starts at 0.75 s. The out-of-range linear drive ends at 120 degrees at 1 s. Halfway through the admitted drive the hinge is 30 degrees. The rejected drives leave the earlier hinge or the initial hinge state available.
   */
  test("records independent rejected prop drives and settles their valid neighbours", async () => {
    const { door } = await drivenDoorState([]);
    const props: IAutoMovieMotionHumanProp[] = [
      { ...door, subject: "overlap" },
      { ...door, subject: "overrun" },
      { ...door, subject: "clean" },
    ];
    const state = await actingPerformanceState(props, [
      {
        start: 0, end: 1, duration: 1,
        motion: { drives: [
          { prop: "overlap", articulation: "hinge", travel: preparedCurve.line(1, [0], [60]) },
          { prop: "overrun", articulation: "hinge", travel: preparedCurve.line(1, [0], [120]) },
          { prop: "clean", articulation: "hinge", travel: preparedCurve.line(1, [0], [60]) },
        ] },
      },
      {
        start: 0.75, end: 1.75, duration: 1,
        motion: { drives: [
          { prop: "overlap", articulation: "hinge", travel: preparedCurve.line(1, [60], [0]) },
        ] },
      },
    ]);
    const settlement: ReturnType<typeof prepareHumanObjectSettlement> = prepareHumanObjectSettlement(state);
    assert.ok(!settlement.success);
    settlement.value();
    assert.deepEqual(settlement.errors.map(({ kind, axis, value, location }: IAutoMovieMotionError): readonly unknown[] =>
      [kind, axis, value, location?.filmTime]), [
      ["cut", "drives", "overlap.hinge", 0.75],
      ["parameter", "drives", 120, 1],
    ]);
    assert.equal(state.props[0]!.travel(1.5)?.hinge, 60);
    assert.equal(state.props[1]!.travel(1.5), undefined);
    assert.equal(state.props[2]!.travel(0.5)?.hinge, 30);
  });
});
