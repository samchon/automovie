import type {
  IAutoMoviePlacedContact,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSweptCapsuleCollision as Sweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { failureType } from "../../../../tooling/test-runner/src/support/archetypes/failureType";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineCollision } from "../index";

describe("AutoMovieEngineCollision", (): void => {
  test("measure contact in the current moving frame", (): void => {
    /** A check of one support contact. */
    type ISupportCheck = Extract<
      IAutoMoviePlacedContact.IProps,
      { kind: "support" }
    >;

    /** A check of one grip contact. */
    type IGripCheck = Extract<IAutoMoviePlacedContact.IProps, { kind: "grip" }>;

    const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

    const QUARTER_TURN: IAutoMovieQuaternion = {
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    };

    const CARRIER: IAutoMovieRigidTransform = {
      position: { x: 10, y: 2, z: 4 },
      rotation: QUARTER_TURN,
    };

    const support: ISupportCheck = {
      kind: "support",
      path: "actors.rook.support",
      maxGap: 0.05,
      maxSlip: 0.1,
    };
    const supportSample: IAutoMoviePlacedContact.ISupportSample = {
      point: { x: 10, y: 4, z: 5 },
      frame: CARRIER,
      anchor: { x: 2, y: 0, z: 1 },
    };
    const resting = AutoMovieEngineCollision.measurePlacedContact({
      ...support,
      sample: {
        point: supportSample.anchor,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        anchor: supportSample.anchor,
      },
    });
    const carried = AutoMovieEngineCollision.measurePlacedContact({
      ...support,
      sample: supportSample,
    });
    const rolling = AutoMovieEngineCollision.measurePlacedContact({
      ...support,
      sample: {
        ...supportSample,
        point: { x: 10, y: 4.5, z: 5 },
        anchor: { x: 2.5, y: 0, z: 1 },
      },
    });
    assert.equal(
      (() =>
        [resting, carried, rolling].every(
          (result) =>
            result.success &&
            result.kind === "support" &&
            nclose(result.gap, 0) &&
            nclose(result.slip, 0) &&
            result.violations.length === 0,
        ))(),
      true,
      "moving deck and active rolling point preserve contact",
    );

    const drifting = AutoMovieEngineCollision.measurePlacedContact({
      ...support,
      sample: { ...supportSample, point: { x: 9.875, y: 4.25, z: 5 } },
    });
    assert.equal(
      (() =>
        drifting.success &&
        drifting.kind === "support" &&
        nclose(drifting.gap, 0.125) &&
        nclose(drifting.slip, 0.25) &&
        drifting.violations.length === 2 &&
        drifting.violations.some(
          ({ path }) => path === "actors.rook.support.gap",
        ) &&
        drifting.violations.some(
          ({ path }) => path === "actors.rook.support.slip",
        ))(),
      true,
      "lift and tangential drift have independent metre findings",
    );

    const penetrating = AutoMovieEngineCollision.measurePlacedContact({
      ...support,
      sample: { ...supportSample, point: { x: 10.125, y: 4, z: 5 } },
    });
    assert.equal(
      (() =>
        penetrating.success &&
        penetrating.kind === "support" &&
        nclose(penetrating.gap, -0.125) &&
        nclose(penetrating.slip, 0) &&
        penetrating.violations.length === 1 &&
        penetrating.violations[0]?.path === "actors.rook.support.gap")(),
      true,
      "penetration has negative normal gap and no slip",
    );

    const grip: IGripCheck = {
      kind: "grip",
      path: "props.lantern.grip",
      maxDistance: 0.05,
      maxAngle: 0.1,
    };
    const gripSample: IAutoMoviePlacedContact.IGripSample = {
      hand: CARRIER,
      prop: { position: { x: 10, y: 2.25, z: 4 }, rotation: QUARTER_TURN },
      expected: { position: { x: 0.25, y: 0, z: 0 }, rotation: IDENTITY },
    };
    const firm = AutoMovieEngineCollision.measurePlacedContact({
      ...grip,
      sample: gripSample,
    });
    const intentionalTurn = AutoMovieEngineCollision.measurePlacedContact({
      ...grip,
      sample: {
        ...gripSample,
        prop: { ...gripSample.prop, rotation: IDENTITY },
        expected: {
          ...gripSample.expected,
          rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      },
    });
    assert.equal(
      (() =>
        [firm, intentionalTurn].every(
          (result) =>
            result.success &&
            result.kind === "grip" &&
            nclose(result.distance, 0) &&
            nclose(result.angle, 0) &&
            result.violations.length === 0,
        ))(),
      true,
      "grip tracks the hand and honors declared in-hand turn",
    );

    const loose = AutoMovieEngineCollision.measurePlacedContact({
      ...grip,
      sample: {
        ...gripSample,
        prop: { position: { x: 10, y: 2.5, z: 4 }, rotation: IDENTITY },
      },
    });
    assert.equal(
      (() =>
        loose.success &&
        loose.kind === "grip" &&
        nclose(loose.distance, 0.25) &&
        nclose(loose.angle, Math.PI / 2) &&
        loose.violations.length === 2 &&
        loose.violations.some(
          ({ path }) => path === "props.lantern.grip.distance",
        ) &&
        loose.violations.some(({ path }) => path === "props.lantern.grip.angle"))(),
      true,
      "grip distance and angular failures are both observable",
    );

    const malformed = AutoMovieEngineCollision.measurePlacedContact({
      ...support,
      maxGap: -1,
      sample: {
        ...supportSample,
        frame: { ...CARRIER, rotation: { ...IDENTITY, w: 0 } },
      },
    });
    assert.equal(
      (() =>
        failureType(AutoMovieEngineCollision.measurePlacedContact(support)) ===
          "unsupported" &&
        !malformed.success &&
        malformed.type === "invalid" &&
        malformed.violations.length === 2 &&
        malformed.violations.some(
          ({ path }) => path === "actors.rook.support.frame.rotation",
        ) &&
        malformed.violations.some(
          ({ path }) => path === "actors.rook.support.maxGap",
        ))(),
      true,
      "missing sample and malformed support have different outcomes",
    );
  });

  test("verify conservative interval decisions on independently known capsule paths", (): void => {
    /** One world-metre coordinate in the explicit fixture axes. */
    function point(x: number, y: number, z: number = 0): IAutoMovieVector3 {
      return { x, y, z };
    }

    const cord: Sweep.ISpan = {
      a0: point(-0.735, -1),
      b0: point(-0.735, 1),
      a1: point(1.265, -0.8),
      b1: point(1.265, 1.2),
      radius: 0.005,
      basis: "displayed",
    };
    const sphere: Sweep.ISpan = {
      a0: point(0, 0),
      b0: point(0, 0),
      a1: point(0, 0),
      b1: point(0, 0),
      radius: 0.02,
      basis: "displayed",
    };
    const request: Sweep.IProps = {
      first: cord,
      second: sphere,
      startSeconds: 10,
      endSeconds: 10.04,
      maxPenetration: 0,
      maxIntervals: 40,
    };
    const result: Sweep.IResult =
      AutoMovieEngineCollision.measureSweptCapsuleCollision(request);
    assert.equal(result.success ? result.type : "deferred", "confirmed");
    if (!result.success || result.type !== "confirmed") return;
    const fraction: number =
      (result.seconds - request.startSeconds) /
      (request.endSeconds - request.startSeconds);
    const cordX: number = -0.735 + 2 * fraction;
    const actual: number = Math.abs(cordX) - (cord.radius + sphere.radius);
    assert.equal(
      actual < 0 &&
        result.startSeconds < result.seconds &&
        result.endSeconds > result.seconds,
      true,
      "actual sample lies inside the crossing interval",
    );
    assert.equal(
      nclose(result.separation, actual, 1e-10),
      true,
      "signed gap at the sample matches the analytic line-to-centre gap",
    );
    assert.equal(
      [-0.735, 0.265, 1.265].every((x: number): boolean => Math.abs(x) > 0.025),
      true,
      "endpoint and midpoint gaps are positive independently of the sampler",
    );
    assert.equal(
      Math.hypot(result.point.x, result.point.y, result.point.z) <
        sphere.radius &&
        Math.hypot(result.point.x - cordX, result.point.z) < cord.radius &&
        Math.abs(cordX) / 2 > cord.radius,
      true,
      "the world witness is inside both analytic solids",
    );
    assert.deepEqual(
      AutoMovieEngineCollision.measureSweptCapsuleCollision(request),
      result,
      "repeat reads do not depend on predecessor state",
    );

    const offset: IAutoMovieVector3 = point(0, 0, 0.03);
    const miss: Sweep.IResult =
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...request,
        second: { ...sphere, a0: offset, b0: offset, a1: offset, b1: offset },
      });
    assert.deepEqual(
      miss,
      { success: true, type: "clear", basis: "displayed", compared: 1 },
      "parallel miss is separated by one outward-rounded envelope",
    );
    const proxy: Sweep.IResult =
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...request,
        first: { ...cord, basis: "proxy" },
      });
    assert.deepEqual(
      proxy.success ? proxy.type : null,
      "proxy",
      "a proxy crossing retains proxy evidence",
    );

    const diagonal: Sweep.ISpan = {
      ...cord,
      a0: point(-1, -1),
      b0: point(1, 1),
      a1: point(-1, -1),
      b1: point(1, 1),
    };
    const far: IAutoMovieVector3 = point(0.5, -0.5);
    assert.deepEqual(
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...request,
        first: diagonal,
        second: { ...sphere, a0: far, b0: far, a1: far, b1: far },
        maxIntervals: 3,
      }),
      { success: false, reason: "budget", compared: 3 },
      "inseparable axis bounds without a penetration witness defer",
    );
    assert.deepEqual(
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...request,
        first: null,
      }),
      { success: false, reason: "unsupported-motion", compared: 0 },
      "unknown temporal motion cannot count as checked",
    );
    assert.deepEqual(
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...request,
        maxIntervals: 0,
      }),
      { success: false, reason: "budget", compared: 0 },
      "zero work remains deferred",
    );
    assert.deepEqual(
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...request,
        maxPenetration: 0.03,
      }),
      { success: true, type: "clear", basis: "displayed", compared: 0 },
      "an allowance exceeding both radii proves no violation",
    );
    assert.throws(
      (): Sweep.IResult =>
        AutoMovieEngineCollision.measureSweptCapsuleCollision({
          ...request,
          endSeconds: 10,
        }),
      /clock/,
    );
  });
});
