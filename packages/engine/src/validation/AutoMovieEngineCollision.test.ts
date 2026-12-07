import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieBodyCollisionResult, IAutoMovieCollisionActor, IAutoMovieKeyframe, IAutoMoviePlacedContact, IAutoMoviePlacedContinuity, IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieSweptCapsuleCollision as Sweep, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { failureType } from "../internal/test/archetypes/failureType";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { validationHasNoWarnings } from "../internal/test/archetypes/validationHasNoWarnings";
import { validationHasWarningCount } from "../internal/test/archetypes/validationHasWarningCount";
import { validationHasWarnings } from "../internal/test/archetypes/validationHasWarnings";
import { IDENTITY_TRANSFORM } from "../internal/test/engine/IDENTITY_TRANSFORM";
import { staticActor } from "../internal/test/engine/staticActor";
import { AutoMovieEngineCollision } from "./AutoMovieEngineCollision";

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

describe("AutoMovieEngineCollision.detectBodyCollision", (): void => {
  /**
   * `detectBodyCollision` reports two actors' capsule overlap as advisory
   * warnings with contact events, and suggests a response from their authored
   * bodies; a malformed sample rate is an error.
   *
   * Fixture: actor A's capsule from (0,0,0) to (1,0,0) and actor B's from (0.5,
   * 0.1, 0) to (0.5, 0.5, 0), both of radius 0.2 (overlap 0.3 m), sampled at 1 Hz
   * over the two-key clips (`staticActor`).
   *
   * Scenarios:
   *
   * 1. Overlap with 2 kg and 3 kg bodies (restitution 0): one warning and one
   *    `contact` event per frame (two), A naming B, the envelope still succeeds,
   *    and the static response carries a zero impulse. Held 5 m apart: nothing.
   * 2. The same overlap with `physicsIntent`: no warning, no response, the two
   *    events kept.
   * 3. Capsules meeting at a shared endpoint (no derivable normal) still warn and
   *    respond.
   * 4. Sample rate 0: failure with a range finding at `.sampleRate`.
   * 5. A 2 kg capsule rising 0.1 m in 1 s against a static 3 kg one 0.3 m above:
   *    restitutions 0.8 and 0.75 bounce with impulse 0.192 and velocities 0.004
   *    and 0.064 m/s; restitution 0 deflects with impulse 0.12 and both 0.04 m/s;
   *    both keep the momentum 2 (0) + 3 (0) + 2 (0.1) = 0.2 kg m/s.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers capsule contact, static and moving impact, suppressed advisory output, separation and an invalid rate.
   * @evidence contracts/development/testing.md#behavioral-verification Calls detectBodyCollision on literal static capsule carriers and a linearly moving actor. It checks events and computed impacts under two restitution choices.
   * @evidence contracts/development/testing.md#independent-expectations At one hertz the static overlap yields two contacts. The 2 and 3 kilogram masses and 0.1 metre-per-second closing speed give impulses 0.192 and 0.12. The resulting velocities preserve momentum 0.2.
   */
  test("detectBodyCollision reports two actors' capsule overlap as advisory warnings with contact events, and suggests a response from their authored bodies; a malformed sample rate is an error", (): void => {
    function A(
      body?: IAutoMovieCollisionActor["body"],
    ): IAutoMovieCollisionActor {
      return staticActor({
        node: "A",
        a: { x: 0, y: 0, z: 0 },
        b: { x: 1, y: 0, z: 0 },
        radius: 0.2,
        ...(body === undefined ? {} : { body }),
      });
    }
    function B(
      y: number,
      body?: IAutoMovieCollisionActor["body"],
    ): IAutoMovieCollisionActor {
      return staticActor({
        node: "B",
        a: { x: 0.5, y, z: 0 },
        b: { x: 0.5, y: y + 0.4, z: 0 },
        radius: 0.2,
        ...(body === undefined ? {} : { body }),
      });
    }

    // 1.
    const hit: IAutoMovieBodyCollisionResult =
      AutoMovieEngineCollision.detectBodyCollision({
        a: A({ mass: 2, centerOfMass: null, friction: 0.5, restitution: 0 }),
        b: B(0.1, { mass: 3, centerOfMass: null, restitution: 0 }),
        sampleRate: 1,
        gainDegPerImpulse: 5,
      });
    assert.ok(validationHasWarningCount("overlap", hit.validation, 2), "two warnings");
    assert.deepEqual(hit.events.map((e) => [e.kind, e.actor, e.target]), [
        ["contact", "A", "B"],
        ["contact", "A", "B"],
      ], "events");
    assert.ok(hit.response !== null &&
        vclose(hit.response.impact.impulse, { x: 0, y: 0, z: 0 }), "zero static impulse");
    const apart: IAutoMovieBodyCollisionResult =
      AutoMovieEngineCollision.detectBodyCollision({
        a: A(),
        b: B(5),
      });
    assert.ok(validationHasNoWarnings("apart", apart.validation) &&
        apart.events.length === 0 &&
        apart.response === null, "apart quiet");

    // 2.
    const intended: IAutoMovieBodyCollisionResult =
      AutoMovieEngineCollision.detectBodyCollision({
        a: A({ mass: 2, centerOfMass: null, friction: 0.5, restitution: 0 }),
        b: B(0.1),
        sampleRate: 1,
        physicsIntent: "choreographed",
      });
    assert.ok(validationHasNoWarnings("intent", intended.validation) &&
        intended.response === null &&
        intended.events.length === 2, "intent");

    // 3.
    const unit: IAutoMovieCollisionActor["body"] = {
      mass: 1,
      centerOfMass: null,
      restitution: 0,
    };
    const shared: IAutoMovieBodyCollisionResult =
      AutoMovieEngineCollision.detectBodyCollision({
        a: A(unit),
        b: staticActor({
          node: "B",
          a: { x: 0, y: 0, z: 0 },
          b: { x: 0, y: 0, z: 1 },
          radius: 0.2,
          body: unit,
        }),
        sampleRate: 1,
      });
    assert.ok(validationHasWarnings("shared", shared.validation) &&
        shared.response !== null, "shared endpoint");

    // 4.
    const zero: IAutoMovieBodyCollisionResult =
      AutoMovieEngineCollision.detectBodyCollision({
        a: A(),
        b: B(5),
        sampleRate: 0,
      });
    assert.ok(zero.validation.success === false &&
        hasViolation(zero.validation, "range", ".sampleRate"), "rate 0");

    // 5.
    function root(height: number): IAutoMovieTransform {
      return {
        translation: { x: 0, y: height, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
    }
    for (const [ra, rb, kind, impulse, va, vb] of [
      [0.8, 0.75, "bounce", 0.192, 0.004, 0.064],
      [0, 0, "deflect", 0.12, 0.04, 0.04],
    ] satisfies [number, number, string, number, number, number][]) {
      const moving: IAutoMovieCollisionActor = A({
        mass: 2,
        centerOfMass: null,
        restitution: ra,
      });
      const first: IAutoMovieKeyframe = moving.motion.keyframes[0]!;
      moving.motion = {
        ...moving.motion,
        keyframes: [
          { ...first, time: 0, pose: { ...first.pose, root: root(0) } },
          { ...first, time: 1, pose: { ...first.pose, root: root(0.1) } },
        ],
      };
      const result: IAutoMovieBodyCollisionResult =
        AutoMovieEngineCollision.detectBodyCollision({
          a: moving,
          b: staticActor({
            node: "B",
            a: { x: 0, y: 0.3, z: 0 },
            b: { x: 1, y: 0.3, z: 0 },
            radius: 0.2,
            body: { mass: 3, centerOfMass: null, restitution: rb },
          }),
          sampleRate: 1,
        });
      const r: IAutoMovieBodyCollisionResult["response"] = result.response;
      assert.ok(result.validation.success &&
          result.events.length === 2 &&
          r !== null &&
          r.impact.kind === kind &&
          vclose(r.impact.impulse, { x: 0, y: impulse, z: 0 }) &&
          vclose(r.impact.velocityA, { x: 0, y: va, z: 0 }) &&
          vclose(r.impact.velocityB, { x: 0, y: vb, z: 0 }) &&
          nclose(2 * r.impact.velocityA.y + 3 * r.impact.velocityB.y, 0.2), kind);
    }
  });
});

describe("AutoMovieEngineCollision.measurePlacedContinuity", (): void => {
  /** A check of one placed transform. */
  type ITransformCheck = Extract<
    IAutoMoviePlacedContinuity.IProps,
    { kind: "transform" }
  >;

  /** A check of one step between two placed endpoints. */
  type IStepCheck = Extract<IAutoMoviePlacedContinuity.IProps, { kind: "step" }>;

  /** A check of who holds a prop across a handoff. */
  type ICustodyCheck = Extract<
    IAutoMoviePlacedContinuity.IProps,
    { kind: "custody" }
  >;

  /**
   * Check malformed placed facts and authored transform and custody boundaries
   * independently of seeking or review order.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers placed TRS admission, intentional or unavailable boundaries, continuous steps and declared custody changes.
   * @evidence contracts/development/testing.md#behavioral-verification Calls measurePlacedContinuity with raw transforms and independent endpoint and holder facts. It checks measured distance and angle, exact finding paths and unsupported states.
   * @evidence contracts/development/testing.md#independent-expectations The half-metre move exceeds its quarter-metre limit and opposite quaternion signs have zero angle. A same-time quarter turn gives pi/2. Explicit allowed holders distinguish early receipt, drop and an authorized null release.
   */
  test("check malformed placed facts and authored transform and custody boundaries independently of seeking or review order", (): void => {
    const transform: ITransformCheck = {
      kind: "transform",
      path: "props.lantern.world",
    };
    const raw = AutoMovieEngineCollision.measurePlacedContinuity({
      ...transform,
      observation: {
        kind: "present",
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 2 },
          scale: { x: 1, y: 0, z: 1 },
        },
      },
    });
    assert.ok(raw.success &&
        raw.motion === undefined &&
        raw.violations.length === 2 &&
        raw.violations.some(
          ({ path }) => path === "props.lantern.world.rotation",
        ) &&
        raw.violations.some(({ path }) => path === "props.lantern.world.scale.y"), "raw TRS checks independent fields before evaluating motion");
    const missing = AutoMovieEngineCollision.measurePlacedContinuity({
      ...transform,
      observation: { kind: "missing" },
    });
    assert.ok(failureType(
          AutoMovieEngineCollision.measurePlacedContinuity(transform),
        ) === "unsupported" &&
        missing.success &&
        missing.violations.length === 1 &&
        missing.violations[0]?.path === "props.lantern.world", "confirmed missing transform fails and unavailable evidence does not claim coverage");

    const before: IAutoMoviePlacedContinuity.IEndpoint = {
      seconds: 1.25,
      transform: IDENTITY_TRANSFORM,
    };
    const edge: IStepCheck = {
      kind: "step",
      path: "actors.rook.root",
      boundary: "continuous",
      before,
      after: {
        seconds: 1.5,
        transform: {
          ...IDENTITY_TRANSFORM,
          translation: { x: 0.5, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: -1 },
        },
      },
    };
    const jump = AutoMovieEngineCollision.measurePlacedContinuity({
      ...edge,
      maxDistance: 0.25,
      maxAngle: 0.01,
    });
    assert.ok(jump.success &&
        jump.motion !== undefined &&
        nclose(jump.motion.distance, 0.5) &&
        nclose(jump.motion.angle, 0) &&
        jump.violations.length === 1 &&
        jump.violations[0]?.path === "actors.rook.root.distance", "continuous pair detects movement and accepts antipodal representation");
    const unbounded = AutoMovieEngineCollision.measurePlacedContinuity(edge);
    assert.ok(unbounded.success &&
        unbounded.motion !== undefined &&
        nclose(unbounded.motion.distance, 0.5) &&
        nclose(unbounded.motion.angle, 0) &&
        unbounded.violations.length === 0, "declared pair without a limit exposes its measurements");

    const seam = AutoMovieEngineCollision.measurePlacedContinuity({
      ...edge,
      after: {
        seconds: before.seconds,
        transform: {
          ...IDENTITY_TRANSFORM,
          rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      },
      maxAngle: 0.1,
    });
    assert.ok(seam.success &&
        seam.motion !== undefined &&
        nclose(seam.motion.distance, 0) &&
        nclose(seam.motion.angle, Math.PI / 2) &&
        seam.violations.length === 1 &&
        seam.violations[0]?.path === "actors.rook.root.angle", "same-time required seam can expose angular discontinuity");

    const reverse = AutoMovieEngineCollision.measurePlacedContinuity({
      ...edge,
      before: edge.after,
      after: edge.before,
    });
    assert.ok(failureType(
          AutoMovieEngineCollision.measurePlacedContinuity({
            ...edge,
            boundary: "cut",
          }),
        ) === "excluded" &&
        failureType(
          AutoMovieEngineCollision.measurePlacedContinuity({
            ...edge,
            boundary: "discontinuity",
          }),
        ) === "excluded" &&
        failureType(
          AutoMovieEngineCollision.measurePlacedContinuity({
            ...edge,
            boundary: "unavailable",
          }),
        ) === "unsupported" &&
        failureType(
          AutoMovieEngineCollision.measurePlacedContinuity({
            kind: "step",
            path: edge.path,
            boundary: "continuous",
            before: edge.before,
          }),
        ) === "unsupported" &&
        reverse.success &&
        reverse.motion === undefined &&
        reverse.violations.length === 1 &&
        reverse.violations[0]?.path === "actors.rook.root.after.seconds", "intentional boundaries exclude pairs while unavailable or unordered pairs remain explicit");

    const custody: Pick<ICustodyCheck, "kind" | "path"> = {
      kind: "custody",
      path: "props.lantern.custody",
    };
    const after = AutoMovieEngineCollision.measurePlacedContinuity({
      ...custody,
      allowed: ["receiver.hand"],
      holder: "receiver.hand",
    });
    const closure = AutoMovieEngineCollision.measurePlacedContinuity({
      ...custody,
      allowed: ["giver.hand"],
      holder: "giver.hand",
    });
    const early = AutoMovieEngineCollision.measurePlacedContinuity({
      ...custody,
      allowed: ["giver.hand"],
      holder: "receiver.hand",
    });
    const dropped = AutoMovieEngineCollision.measurePlacedContinuity({
      ...custody,
      allowed: ["receiver.hand"],
      holder: null,
    });
    const released = AutoMovieEngineCollision.measurePlacedContinuity({
      ...custody,
      allowed: [null],
      holder: null,
    });
    assert.ok([after, closure, released].every(
          (result) => result.success && result.violations.length === 0,
        ) &&
        [early, dropped].every(
          (result) =>
            result.success &&
            result.violations.length === 1 &&
            result.violations[0]?.path === "props.lantern.custody.holder",
        ) &&
        failureType(
          AutoMovieEngineCollision.measurePlacedContinuity({
            ...custody,
            allowed: ["receiver.hand"],
          }),
        ) === "unsupported", "declared handoff and release remain independent of observation order");
  });
});
