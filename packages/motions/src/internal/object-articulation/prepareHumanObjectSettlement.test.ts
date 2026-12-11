import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingPerformanceState } from "../test/motions/actingPerformanceState";
import { drivenDoorState } from "../test/motions/drivenDoorState";
import { preparedCurve } from "../test/motions/preparedCurve";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanObjectSettlement } from "./prepareHumanObjectSettlement";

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
    const apply = prepareHumanObjectSettlement(sequential);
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
    assert.throws(
      () => prepareHumanObjectSettlement({ ...overlapping, diagnostics: undefined }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "cut" &&
        err.axis === "drives",
    );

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
    assert.throws(
      () => prepareHumanObjectSettlement({ ...outOfRange, diagnostics: undefined }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "drives",
    );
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
    prepareHumanObjectSettlement(state)();
    assert.deepEqual(state.diagnostics?.map(({ kind, axis, value, location }) =>
      [kind, axis, value, location?.filmTime]), [
      ["cut", "drives", "overlap.hinge", 0.75],
      ["parameter", "drives", 120, 1],
    ]);
    assert.equal(state.props[0]!.travel(1.5)?.hinge, 60);
    assert.equal(state.props[1]!.travel(1.5), undefined);
    assert.equal(state.props[2]!.travel(0.5)?.hinge, 30);
  });
});
