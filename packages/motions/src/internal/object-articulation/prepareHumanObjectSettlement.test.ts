import { drivenDoorState } from "../../../../../test/src/support/motions/drivenDoorState";
import { preparedCurve } from "../../../../../test/src/support/motions/preparedCurve";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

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
      () => prepareHumanObjectSettlement(overlapping),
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
      () => prepareHumanObjectSettlement(outOfRange),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "drives",
    );
  });
});
