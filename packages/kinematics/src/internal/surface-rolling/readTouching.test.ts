import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRig,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { drawWheel } from "../test/drawWheel";
import { refuseStaged } from "../test/refuseStaged";

describe("What two sides that touch do at one second", (): void => {
  const RADIUS: number = 0.5;
  const STILL: number = 0.01;
  const DEGREE: number = 180 / Math.PI;
  /** A place of touch is followed over a millisecond. */
  const NEAR: number = 0.002;
  const [ground, wheel] = [GROUND_RIG, drawWheel({ kind: "cylinder", radius: RADIUS })].map(
    (rig: IAutoMovieRig) =>
      acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })),
  );
  const bodies = [{ rig: ground! }, { rig: wheel! }];
  const siteOf = (body: number, id: string): IAutoMovieResolvedFrame => {
    const { rig, sites } = bodies[body]!.rig;
    const site: number = rig.sites!.findIndex((one) => one.id === id);
    const { on } = rig.sites![site]!;
    assert.ok(on.type === "link");
    return {
      type: "fixed",
      body,
      link: sites[site]!.link,
      site,
      transform: on.frame,
    };
  };
  const [top, tread] = [siteOf(0, "top"), siteOf(1, "tread")];
  /** Every link of a body at one place, with one velocity. */
  const at = (
    body: number,
    height: number,
    linear: IAutoMovieVector3,
    angular: IAutoMovieVector3,
  ): IAutoMovieStagedSampleBody => {
    const { links } = bodies[body]!.rig;
    return {
      type: "present",
      frames: Float64Array.from(
        links.flatMap(() => [0, height, 0, 0, 0, 0, 1]),
      ),
      velocities: Float64Array.from(
        links.flatMap(() => [
          linear.x,
          linear.y,
          linear.z,
          angular.x,
          angular.y,
          angular.z,
        ]),
      ),
      values: new Float64Array(0),
      rates: new Float64Array(0),
      loose: [],
      looseSpeeds: [],
      cells: [],
    };
  };
  const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  /** The wheel at 2 m/s along `+X`, or at none, with a turn about `+Z` in radians per second. */
  const sampleOf = (speed: number, turn: number): IAutoMovieStagedSample => ({
    second: 1,
    side: "right",
    bodies: [
      at(0, 0, NONE, NONE),
      at(1, RADIUS, { x: speed, y: 0, z: 0 }, { x: 0, y: 0, z: turn * DEGREE }),
    ],
    relations: Int32Array.of(0),
  });
  const read = (
    sample: IAutoMovieStagedSample,
    [a, b]: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = [
      top,
      tread,
    ],
  ): AutoMovieKinematicsSurfaceRolling.ITouching =>
    acceptStaged(
      AutoMovieKinematicsSurfaceRolling.touch({
        bodies,
        sample,
        a,
        b,
        still: STILL,
      }),
    );

  test("a wheel that turns by its way over its radius rolls over both sides alike", (): void => {
    const { state, point, slip, along } = read(sampleOf(2, -2 / RADIUS));
    assert.equal(state, "rolls");
    assert.ok(slip < NEAR);
    for (const one of along) assert.ok(Math.abs(one - 2) < NEAR, `${along}`);
    // It touches along a line as wide as the tyre.
    assert.ok(Math.hypot(point.x, point.y) < NEAR);
    assert.ok(Math.abs(point.z) < RADIUS / 5 + NEAR);
  });

  test("a wheel that is dragged slides with one place of its rim, and one that spins with one place of the ground", (): void => {
    const dragged = read(sampleOf(2, 0));
    assert.equal(dragged.state, "slides");
    assert.ok(Math.abs(dragged.slip - 2) < NEAR);
    assert.ok(Math.abs(dragged.along[0] - 2) < NEAR && dragged.along[1] < NEAR);
    const spun = read(sampleOf(0, 3), [tread, top]);
    assert.equal(spun.state, "slides");
    assert.ok(Math.abs(spun.slip - 3 * RADIUS) < NEAR);
    // The sides stand in the order in which they were asked.
    assert.ok(Math.abs(spun.along[0] - 3 * RADIUS) < NEAR && spun.along[1] < NEAR);
  });

  test("what stands holds", (): void => {
    assert.equal(read(sampleOf(0, 0)).state, "holds");
  });

  test("a sample without speeds or without a body gives no value", (): void => {
    const { bodies: both, ...rest } = sampleOf(0, 0);
    const [first, second] = both;
    assert.ok(second!.type === "present");
    for (const other of [
      { ...second!, velocities: null },
      { type: "absent" } as const,
    ])
      assert.deepEqual(
        refuseStaged(
          AutoMovieKinematicsSurfaceRolling.touch({
            bodies,
            sample: { ...rest, bodies: [first!, other] },
            a: top,
            b: tread,
            still: STILL,
          }),
        ).map(({ kind }) => kind),
        ["missing"],
      );
  });
});
