import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBalanceLateralShift } from "./prepareHumanBalanceLateralShift";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanBalanceLateralShift", () => {
  test("maps positive shift to +90 deg heading and negative shift to -90 deg heading within the standing base", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing = motionActionContext(body, {});

    const left = prepareHumanBalanceLateralShift(standing, 0.04);
    assert.deepEqual(left.toward, { type: "heading", azimuth: 90 });
    assert.ok(nclose(left.shift, 0.04, 1e-12));

    const right = prepareHumanBalanceLateralShift(standing, -0.04);
    assert.deepEqual(right.toward, { type: "heading", azimuth: -90 });
    assert.ok(nclose(right.shift, 0.04, 1e-12));
  });

  test("refuses zero shift, non-standing entry, and shifts that push the centre of mass outside the base", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing = motionActionContext(body, {});
    assert.throws(
      () => prepareHumanBalanceLateralShift(standing, 0),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "by",
    );

    const seated = motionActionContext(body, {}, { base: { kind: "seated" } });
    assert.throws(
      () => prepareHumanBalanceLateralShift(seated, 0.04),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base",
    );

    assert.throws(
      () => prepareHumanBalanceLateralShift(standing, 0.8),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "by",
    );
  });
});
