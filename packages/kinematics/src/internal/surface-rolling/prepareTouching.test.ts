import { AutoMovieGeometryMath } from "@automovie/geometry";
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
  /** Reference tolerance for sample checks. */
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
      AutoMovieKinematicsSurfaceRolling.prepareTouch({
        bodies,
        a,
        b,
        still: STILL,
      })(sample),
    );

  test("a wheel that turns by its way over its radius rolls over both sides alike", (): void => {
    const { state, point, slip, along } = read(sampleOf(2, -2 / RADIUS));
    assert.equal(state, "rolls");
    assert.ok(slip < NEAR);
    assert.ok(along);
    for (const one of along) assert.ok(Math.abs(one - 2) < NEAR, `${along}`);
    // It touches along a line as wide as the tyre.
    assert.ok(AutoMovieGeometryMath.hypot(point.x, point.y) < NEAR);
    assert.ok(Math.abs(point.z) < RADIUS / 5 + NEAR);
  });

  test("a wheel that is dragged slides with one place of its rim, and one that spins with one place of the ground", (): void => {
    const dragged = read(sampleOf(2, 0));
    assert.equal(dragged.state, "slides");
    assert.ok(Math.abs(dragged.slip - 2) < NEAR);
    assert.ok(dragged.along);
    assert.ok(Math.abs(dragged.along[0] - 2) < NEAR && dragged.along[1] < NEAR);
    const spun = read(sampleOf(0, 3), [tread, top]);
    assert.equal(spun.state, "slides");
    assert.ok(Math.abs(spun.slip - 3 * RADIUS) < NEAR);
    // The sides stand in the order in which they were asked.
    assert.ok(spun.along);
    assert.ok(Math.abs(spun.along[0] - 3 * RADIUS) < NEAR && spun.along[1] < NEAR);
  });

  test("what stands holds", (): void => {
    assert.equal(read(sampleOf(0, 0)).state, "holds");
  });

  test("a sample without speeds or without a body gives no value", (): void => {
    const { bodies: both, ...rest } = sampleOf(0, 0);
    const [first, second] = both;
    assert.ok(second!.type === "present");
    const touch = AutoMovieKinematicsSurfaceRolling.prepareTouch({ bodies, a: top, b: tread, still: STILL });
    for (const other of [
      { ...second!, velocities: null },
      { type: "absent" } as const,
    ])
      assert.deepEqual(
        refuseStaged(touch({ ...rest, bodies: [first!, other] })).map(({ kind }) => kind),
        ["missing"],
      );
    // What failed at one second leaves nothing behind for another one.
    assert.equal(acceptStaged(touch(sampleOf(0, 0))).state, "holds");
  });

  test("two round sides are read at any second in any order", (): void => {
    const still: IAutoMovieStagedSample = {
      ...sampleOf(0, 0),
      bodies: [at(1, 0, NONE, NONE), at(1, 2 * RADIUS, NONE, NONE)],
    };
    const moved: IAutoMovieStagedSample = {
      ...still,
      bodies: [at(1, 0, NONE, NONE), at(1, 2 * RADIUS, { x: 2, y: 0, z: 0 }, NONE)],
    };
    const prepare = (): ReturnType<typeof AutoMovieKinematicsSurfaceRolling.prepareTouch> => AutoMovieKinematicsSurfaceRolling.prepareTouch({
      bodies: [{ rig: wheel! }, { rig: wheel! }], a: { ...tread, body: 0 } as IAutoMovieResolvedFrame, b: tread, still: STILL,
    });
    const touch = prepare();
    const states = [still, moved, still].map((sample) => acceptStaged(touch(sample)));
    assert.deepEqual(states.map(({ state }) => state), ["holds", "slides", "holds"]);
    for (const [index, sample] of [still, moved, still].entries())
      assert.deepEqual(states[index], acceptStaged(prepare()(sample)));
  });

  test("two spheres follow the instantaneous tangent at any speed in either order", () => {
    const ball = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind: "sphere", radius: RADIUS }) }));
    const site = ball.rig.sites![0]!.on;
    assert.ok(site.type === "link");
    const frame = (body: number) => ({
      type: "fixed" as const, body, link: ball.sites[0]!.link, site: 0, transform: site.frame,
    });
    for (const first of [0, 1]) {
      const touch = AutoMovieKinematicsSurfaceRolling.prepareTouch({
        bodies: [{ rig: ball }, { rig: ball }], a: frame(first), b: frame(1 - first), still: STILL,
      });
      for (const speed of [2000, -1, 10, 2000]) {
        const seen = acceptStaged(touch({
          ...sampleOf(0, 0),
          bodies: [at(1, 0, NONE, NONE), at(1, 2 * RADIUS, { x: speed, y: 0, z: 0 },
            { x: 0, y: 0, z: -speed * DEGREE / RADIUS })],
        }));
        assert.equal(seen.state, "rolls");
        assert.ok(seen.slip < 1e-10);
        assert.ok(seen.along);
        for (const along of seen.along)
          assert.ok(Math.abs(along - Math.abs(speed) / 2) < 1e-9, String(along));
      }
    }
  });

  test("hold, roll, and slide speeds scale cleanly across small and large wheel radii", (): void => {
    for (const radius of [0.05, 5]) {
      const scaledWheel = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind: "cylinder", radius }) }));
      const scaledBodies = [{ rig: ground! }, { rig: scaledWheel }];
      const { rig: wRig, sites: wSites } = scaledWheel;
      const wSite = wRig.sites!.findIndex((one) => one.id === "tread");
      const wOn = wRig.sites![wSite]!.on;
      assert.ok(wOn.type === "link");
      const wTread: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: wSites[wSite]!.link, site: wSite, transform: wOn.frame };
      const speed = 2 * radius;
      const makeSample = (vx: number, omegaZ: number): IAutoMovieStagedSample => ({
        second: 1,
        side: "right",
        bodies: [
          at(0, 0, NONE, NONE),
          {
            type: "present",
            frames: Float64Array.from(scaledWheel.links.flatMap(() => [0, radius, 0, 0, 0, 0, 1])),
            velocities: Float64Array.from(scaledWheel.links.flatMap(() => [vx, 0, 0, 0, 0, omegaZ * DEGREE])),
            values: new Float64Array(0),
            rates: new Float64Array(0),
            loose: [],
            looseSpeeds: [],
            cells: [],
          },
        ],
        relations: Int32Array.of(0),
      });
      const touch = AutoMovieKinematicsSurfaceRolling.prepareTouch({
        bodies: scaledBodies,
        a: top,
        b: wTread,
        still: 0.01 * radius,
      });
      const rolling = acceptStaged(touch(makeSample(speed, -speed / radius)));
      assert.equal(rolling.state, "rolls");
      assert.ok(rolling.slip < 0.005 * radius);
      const sliding = acceptStaged(touch(makeSample(speed, 0)));
      assert.equal(sliding.state, "slides");
      assert.ok(Math.abs(sliding.slip - speed) < 0.005 * radius);
      assert.equal(acceptStaged(touch(makeSample(0, 0))).state, "holds");
    }
  });

  test("analytic contact migration for spheres and wheels over a flat plane stays exact even at high spin", (): void => {
    for (const kind of ["sphere", "cylinder"] as const) {
      const radius: number = 0.5;
      const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind, radius }) }));
      const wSite = rig.rig.sites!.findIndex((one) => one.id === "tread");
      const wOn = rig.rig.sites![wSite]!.on;
      assert.ok(wOn.type === "link");
      const wTread: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: rig.sites[wSite]!.link, site: wSite, transform: wOn.frame };
      const touch = AutoMovieKinematicsSurfaceRolling.prepareTouch({
        bodies: [{ rig: ground! }, { rig }],
        a: top,
        b: wTread,
        still: 1e-6,
      });
      // High spin: omega = -40 rad/s, pure rolling speed v = 20 m/s.
      const speed: number = 20;
      const omegaZ: number = -speed / radius;
      const rolling = acceptStaged(touch({
        second: 1,
        side: "right",
        bodies: [
          at(0, 0, NONE, NONE),
          {
            type: "present",
            frames: Float64Array.from(rig.links.flatMap(() => [0, radius, 0, 0, 0, 0, 1])),
            velocities: Float64Array.from(rig.links.flatMap(() => [speed, 0, 0, 0, 0, omegaZ * DEGREE])),
            values: new Float64Array(0),
            rates: new Float64Array(0),
            loose: [],
            looseSpeeds: [],
            cells: [],
          },
        ],
        relations: Int32Array.of(0),
      }));
      assert.equal(rolling.state, "rolls");
      assert.ok(rolling.slip < 1e-11, `${kind} high-spin pure rolling slip was ${rolling.slip}`);
      assert.ok(rolling.along);
      assert.ok(Math.abs(rolling.along[0]! - speed) < 1e-11, `${kind} along[0] was ${rolling.along[0]}`);
      assert.ok(Math.abs(rolling.along[1]! - speed) < 1e-11, `${kind} along[1] was ${rolling.along[1]}`);
    }
  });

  test("curved non-sphere contacts certify tangent migration across extreme curvature ratios and speeds, and prepareTouch reads rig sites once", (): void => {
    // 100:1 radius ratio: a cylinder (radius 0.05 m) rolling over a large sphere (radius 5.0 m).
    const rSmall = 0.05;
    const rLarge = 5.0;
    const drum = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind: "sphere", radius: rLarge }) }));
    const roller = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind: "cylinder", radius: rSmall }) }));
    const frameOf = (body: number, rig: typeof drum): IAutoMovieResolvedFrame => {
      const site = rig.rig.sites![0]!.on;
      assert.ok(site.type === "link");
      return { type: "fixed", body, link: rig.sites[0]!.link, site: 0, transform: site.frame };
    };
    let siteReads = 0;
    const watchedRoller = {
      ...roller,
      rig: {
        ...roller.rig,
        get sites() {
          ++siteReads;
          return roller.rig.sites;
        },
      },
    };
    const touch = AutoMovieKinematicsSurfaceRolling.prepareTouch({
      bodies: [{ rig: drum }, { rig: watchedRoller }],
      a: frameOf(0, drum),
      b: frameOf(1, roller),
      still: 1e-5,
    });
    const prepReads = siteReads;
    assert.ok(prepReads > 0);
    const makePair = (vx: number, omegaZ: number): IAutoMovieStagedSample => ({
      second: 1,
      side: "right",
      bodies: [
        {
          type: "present",
          frames: Float64Array.from(drum.links.flatMap(() => [0, 0, 0, 0, 0, 0, 1])),
          velocities: Float64Array.from(drum.links.flatMap(() => [0, 0, 0, 0, 0, 0])),
          values: new Float64Array(0),
          rates: new Float64Array(0),
          loose: [],
          looseSpeeds: [],
          cells: [],
        },
        {
          type: "present",
          frames: Float64Array.from(roller.links.flatMap(() => [0, rLarge + rSmall, 0, 0, 0, 0, 1])),
          velocities: Float64Array.from(roller.links.flatMap(() => [vx, 0, 0, 0, 0, omegaZ * DEGREE])),
          values: new Float64Array(0),
          rates: new Float64Array(0),
          loose: [],
          looseSpeeds: [],
          cells: [],
        },
      ],
      relations: Int32Array.of(0),
    });
    // Pure rolling at normal and very high speed: contact point migrates at v * rLarge / (rLarge + rSmall).
    for (const speed of [0.5, 50, 500]) {
      const omegaZ = -speed / rSmall;
      const seen = acceptStaged(touch(makePair(speed, omegaZ)));
      const expectedAlong = speed * (rLarge / (rLarge + rSmall));
      assert.equal(seen.state, "rolls");
      assert.ok(seen.slip < 1e-7 * speed, `slip=${seen.slip}`);
      assert.ok(seen.along);
      for (const along of seen.along)
        assert.ok(Math.abs(along - expectedAlong) < 1e-6 * speed, `along=${along}, expected=${expectedAlong}`);
    }
    // Repeated sample evaluations do not re-read rig.sites (prepared once).
    const after3 = siteReads;
    for (let i = 0; i < 8; ++i) acceptStaged(touch(makePair(1 + i, -(1 + i) / rSmall)));
    assert.equal(siteReads, after3);
    assert.equal(after3, prepReads);
  });
});
