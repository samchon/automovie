import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { cartWithout } from "../test/trial/cartWithout";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { withTimed } from "../test/trial/withTimed";

/** A cycle whose passes each last as long as a frame needs for some metres in another one. */
const strides = (metres: number, frame: IAutoMovieFrameReference, within: IAutoMovieFrameReference = TRIAL_WORLD, least: number = 0.1): IAutoMovieStagingStatement => ({
  type: "cycle", id: "strides", from: atMoment("begin"),
  period: { least, prefers: { type: "way", frame, in: within, metres } },
  until: { type: "moment", at: atMoment("end"), pass: "cut" }, members: [{ phase: 0, statements: [] }],
});

/** The seconds at which the passes begin that the cart needs on its 4 m in 4 s, and where it is then. */
const passesOf = (cycle: IAutoMovieStagingStatement) =>
  withTimed(createDrive([cycle]), ({ staging, schedule: { seconds }, ways }) =>
    Array.from(staging.cycles[0]!.begins, (moment) => seconds[moment]!).filter((second) => second <= 4).map((second) => {
      const place: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(ways[0]!.place, second, "left", place);
      return { second, z: second === 0 ? 0 : place[2]! };
    }),
  );

describe("Passes that last as long as a frame needs for a way", (): void => {
  test("each begins where the frame has gone on by the way, faster in the middle than at the ends", (): void => {
    for (const frame of [onBody("cart"), cartWithout()]) {
      const passes = passesOf(strides(1, frame));
      passes.slice(0, 4).forEach(({ z }, pass) => near(z, pass, 0.002, `the cart at the begin of pass ${pass}`));
      const [first, second] = passes.map(({ second: from }, pass) => (passes[pass + 1]?.second ?? 4) - from);
      assert.ok(second! < first!);
    }
  });

  test("the way counts as it is seen in the other frame", (): void => {
    // Seen from the cart, the box goes the same 4 m the other way.
    passesOf(strides(1, onBody("box"), onBody("cart"))).slice(0, 4).forEach(({ z }, pass) =>
      near(z, pass, 0.002, `the cart at the begin of pass ${pass}`));
  });

  test("the last one that has begun lasts to the end where the frame goes no further", (): void => {
    const passes = passesOf(strides(3, onBody("cart")));
    assert.equal(passes.filter(({ second }) => second < 4 - 1e-6).length, 2);
    near(passes[1]!.z, 3, 0.002, "the cart at the begin of the last pass");
    // The box stands still beside the cart's way, so its first pass is the only one.
    assert.equal(passesOf(strides(1, onBody("box"))).filter(({ second }) => second < 4 - 1e-6).length, 1);
  });

  test("a bound of a pass holds before the way", (): void => {
    const passes = passesOf(strides(1, onBody("cart"), TRIAL_WORLD, 1.2));
    near(passes[1]!.z, 1, 0.002, "the cart at the begin of the second pass");
    // In the middle of its way the cart needs less than that for a metre.
    near(passes[2]!.second - passes[1]!.second, 1.2, 0.001, "the least time of the second pass");
  });

  test("a way that stays unproven is told in the round that its passes time", (): void => {
    // The cart enters at 1 m/s and leaves at 3, so its speed has a second rate. Halving that ends
    // at a quarter second cannot bring the bound of that rate within the distance.
    const drive = createDrive([strides(2, onBody("cart"))]);
    const told = withTimed({
      ...drive,
      tolerance: { ...drive.tolerance, time: 0.25 },
      statements: drive.statements.map((one) => one.type === "path" && one.course.type === "points" ? {
        ...one, pace: { type: "keyed" },
        course: {
          ...one.course,
          points: one.course.points.map((point, i) => ({
            ...point, at: atMoment(i === 0 ? "begin" : "end"), velocity: { x: 0, y: 0, z: i === 0 ? 1 : 3 },
          })),
        },
      } : one),
    }, (timed) => timed.told);
    const open = told.filter(({ kind, reason }) => kind === "undecided" && reason.startsWith("The way covered"));
    assert.equal(open.length, 1);
    assert.equal(open[0]!.severity, "warning");
    assert.ok(open[0]!.segments.length > 0);
  });
});
