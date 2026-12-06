import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { jumpLandingHeading } from "./jumpLandingHeading";

const floor: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };

test("lands whole rotations upright and adds the remaining yaw on the floor", () => {
  assert.equal(jumpLandingHeading({ to: floor, rotation: { twist: 2 } }, 37), 37);
  assert.equal(
    jumpLandingHeading({ to: floor, rotation: { twist: 2.25 } }, 37),
    127,
  );
  assert.equal(
    jumpLandingHeading(
      { to: floor, rotation: { somersault: 1, twist: 0.5 } },
      37,
    ),
    217,
  );
  assert.equal(
    jumpLandingHeading({ to: floor, rotation: { twist: -0.25 } }, 37),
    -53,
  );
});

test("locates upright and turned-support landing refusals", () => {
  const cases: readonly {
    params: Parameters<typeof jumpLandingHeading>[0];
    axis: string;
  }[] = [
    { params: { to: floor, rotation: { somersault: 0.5 } }, axis: "turns" },
    { params: { to: { ...floor, y: 0.3 }, rotation: { twist: 0.25 } }, axis: "to" },
    { params: { to: floor, on: "box", rotation: { twist: 0.25 } }, axis: "on" },
  ];
  for (const { params, axis } of cases)
    assert.throws(
      () => jumpLandingHeading(params, 37),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
    );
});
