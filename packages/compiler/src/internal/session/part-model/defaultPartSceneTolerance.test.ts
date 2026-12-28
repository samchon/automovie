import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePartModel,
  IAutoMoviePartScene,
  IAutoMovieQuaternion,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieTolerance,
  IAutoMovieVector3,
  IAutoMovieVisualApproximationPolicy,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";

const POLICY: IAutoMovieVisualApproximationPolicy = {
  maxRotationDegrees: 0.5,
  maxRelativePosition: 0.005,
  maxRelativeSize: 0.005,
};

function shortestRotationErrorDegrees(
  actual: IAutoMovieQuaternion,
  reference: IAutoMovieQuaternion,
): number {
  return AutoMovieGeometryMath.degrees(
    AutoMovieGeometryQuaternion.angleAfterNormalize(actual, reference),
  );
}

interface IVerdict {
  readonly passed: boolean;
  readonly error: number;
  readonly limit: number;
}

function checkVisualRotation(input: { readonly errorDegrees: number }): IVerdict {
  const { errorDegrees } = input;
  const limit: number = POLICY.maxRotationDegrees;
  const valid: boolean = Number.isFinite(errorDegrees) && errorDegrees >= 0 && errorDegrees <= 180;
  return {
    passed: valid && errorDegrees <= limit,
    error: valid ? errorDegrees : NaN,
    limit,
  };
}

function checkVisualPosition(input: {
  readonly displacement: number;
  readonly referenceExtent: number;
}): IVerdict {
  const { displacement, referenceExtent } = input;
  const validScale: boolean = Number.isFinite(referenceExtent) && referenceExtent > 0;
  const validError: boolean = Number.isFinite(displacement) && displacement >= 0;
  const limit: number = validScale ? POLICY.maxRelativePosition * referenceExtent : NaN;
  return {
    passed: validScale && validError && displacement <= limit,
    error: validError ? displacement : NaN,
    limit,
  };
}

function checkVisualSize(input: {
  readonly actual: number;
  readonly reference: number;
  readonly characteristicExtent?: number;
}): IVerdict {
  const { actual, reference, characteristicExtent } = input;
  const validValues: boolean = Number.isFinite(actual) && Number.isFinite(reference);
  const error: number = validValues ? Math.abs(actual - reference) : NaN;
  const magnitude: number = validValues ? Math.abs(reference) : NaN;
  const scale: number =
    magnitude > 0
      ? magnitude
      : characteristicExtent !== undefined && Number.isFinite(characteristicExtent) && characteristicExtent > 0
        ? characteristicExtent
        : NaN;
  const limit: number = Number.isFinite(scale) ? POLICY.maxRelativeSize * scale : NaN;
  return {
    passed: validValues && Number.isFinite(limit) && error <= limit,
    error,
    limit,
  };
}

function boxPartModel(id: string, width: number, height: number, depth: number): IAutoMoviePartModel {
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width, height, depth },
          weight: { type: "measured", kg: 1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {
          origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    },
  };
}

function frameOnlyPartModel(id: string): IAutoMoviePartModel {
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "frame",
        ports: {
          origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    },
  };
}

function yawQuaternion(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

function negateQuaternion(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
}

describe("IAutoMovieVisualApproximationPolicy bounds and stagePartScene visual defaults", () => {
  test("enforces inclusive 0.5 deg shortest orientation, 0.5% local position, and 0.5% size bounds with zero-reference and translation invariance", () => {
    // 1. Rotation: below, at (inclusive), above, antipodal double-cover, and composed end result.
    const ref45: IAutoMovieQuaternion = yawQuaternion(45);
    assert.deepEqual(checkVisualRotation({ errorDegrees: 0.499 }), {
      passed: true,
      error: 0.499,
      limit: 0.5,
    });
    assert.deepEqual(checkVisualRotation({ errorDegrees: 0.5 }), {
      passed: true,
      error: 0.5,
      limit: 0.5,
    });
    assert.deepEqual(checkVisualRotation({ errorDegrees: 0.5001 }), {
      passed: false,
      error: 0.5001,
      limit: 0.5,
    });
    assert.equal(checkVisualRotation({ errorDegrees: -0.01 }).passed, false);
    assert.equal(checkVisualRotation({ errorDegrees: NaN }).passed, false);

    // Equivalent orientation (-q vs q) has exact zero shortest orientation error.
    assert.equal(shortestRotationErrorDegrees(negateQuaternion(ref45), ref45), 0);
    const antipodalAtLimit: number = shortestRotationErrorDegrees(
      negateQuaternion(yawQuaternion(45.5)),
      ref45,
    );
    assert.ok(Math.abs(antipodalAtLimit - 0.5) < 1e-12);
    assert.equal(checkVisualRotation({ errorDegrees: antipodalAtLimit }).passed, true);
    const antipodalAbove: number = shortestRotationErrorDegrees(
      negateQuaternion(yawQuaternion(45.51)),
      ref45,
    );
    assert.equal(checkVisualRotation({ errorDegrees: antipodalAbove }).passed, false);

    // Composed end result: two 0.249° steps compose to 0.498° <= 0.5° (pass); two 0.251° steps compose to 0.502° > 0.5° (fail).
    const stepPass = yawQuaternion(0.249);
    const composedPass = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(ref45, stepPass),
      stepPass,
    );
    assert.equal(
      checkVisualRotation({ errorDegrees: shortestRotationErrorDegrees(composedPass, ref45) }).passed,
      true,
    );
    const stepFail = yawQuaternion(0.251);
    const composedFail = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(ref45, stepFail),
      stepFail,
    );
    assert.equal(
      checkVisualRotation({ errorDegrees: shortestRotationErrorDegrees(composedFail, ref45) }).passed,
      false,
    );

    // 2. Local position: below, at (inclusive), above, zero-extent refusal, and world-origin invariance.
    const extent: number = 2.0;
    assert.deepEqual(checkVisualPosition({ displacement: 0.0099, referenceExtent: extent }), {
      passed: true,
      error: 0.0099,
      limit: 0.01,
    });
    assert.deepEqual(checkVisualPosition({ displacement: 0.01, referenceExtent: extent }), {
      passed: true,
      error: 0.01,
      limit: 0.01,
    });
    assert.deepEqual(checkVisualPosition({ displacement: 0.0101, referenceExtent: extent }), {
      passed: false,
      error: 0.0101,
      limit: 0.01,
    });
    assert.equal(checkVisualPosition({ displacement: 0, referenceExtent: 0 }).passed, false);
    assert.equal(checkVisualPosition({ displacement: 0, referenceExtent: -1 }).passed, false);

    // Common world translation by (+10000, -5000, +8000) m leaves local displacement and verdict invariant.
    const shift: IAutoMovieVector3 = { x: 10000, y: -5000, z: 8000 };
    const localRef: IAutoMovieVector3 = { x: 0.3, y: 0.4, z: -0.2 };
    const localAbove: IAutoMovieVector3 = { x: 0.3 + 0.012, y: 0.4, z: -0.2 };
    const shiftedRef: IAutoMovieVector3 = AutoMovieGeometryVector3.add(localRef, shift);
    const shiftedAbove: IAutoMovieVector3 = AutoMovieGeometryVector3.add(localAbove, shift);
    const localDisp: number = AutoMovieGeometryVector3.distance(localAbove, localRef);
    const shiftedDisp: number = AutoMovieGeometryVector3.distance(shiftedAbove, shiftedRef);
    assert.ok(Math.abs(localDisp - shiftedDisp) < 1e-11);
    assert.equal(checkVisualPosition({ displacement: localDisp, referenceExtent: extent }).passed, false);
    assert.equal(checkVisualPosition({ displacement: shiftedDisp, referenceExtent: extent }).passed, false);

    // 3. Size: below, at (inclusive), above, negative reference magnitude, and zero reference handling.
    assert.deepEqual(checkVisualSize({ actual: 1.9901, reference: 2.0 }), {
      passed: true,
      error: Math.abs(1.9901 - 2.0),
      limit: 0.01,
    });
    assert.deepEqual(checkVisualSize({ actual: 2.01, reference: 2.0 }), {
      passed: true,
      error: Math.abs(2.01 - 2.0),
      limit: 0.01,
    });
    assert.deepEqual(checkVisualSize({ actual: 2.0101, reference: 2.0 }), {
      passed: false,
      error: Math.abs(2.0101 - 2.0),
      limit: 0.01,
    });
    assert.equal(checkVisualSize({ actual: -2.01, reference: -2.0 }).passed, true);
    // Zero reference size fails when no positive characteristic extent is provided.
    assert.equal(checkVisualSize({ actual: 0, reference: 0 }).passed, false);
    assert.equal(checkVisualSize({ actual: 0, reference: 0, characteristicExtent: 0 }).passed, false);
    // Zero reference size with defined positive characteristic extent = 0.2 m -> limit = 0.001 m.
    assert.equal(checkVisualSize({ actual: 0.001, reference: 0, characteristicExtent: 0.2 }).passed, true);
    assert.equal(checkVisualSize({ actual: 0.00101, reference: 0, characteristicExtent: 0.2 }).passed, false);
  });

  test("derives local-extent visual defaults, uses owner space extent on zero-extent body, and reports missing tolerance when no extent exists", () => {
    const observed: IAutoMovieTolerance[] = [];
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            motion(props) {
              const declaration = props.staging;
              assert.ok(typeof declaration !== "string" && "tolerance" in declaration);
              observed.push(declaration.tolerance);
              return staging.motion(props);
            },
          };
        };
      },
    });
    try {
      const big = boxPartModel("big", 2.0, 0.4, 0.4);
      const small = boxPartModel("small", 0.05, 0.05, 0.05);
      const frame = frameOnlyPartModel("ghost");
      const marker = boxPartModel("marker", 0.4, 0.2, 0.2);
      assert.ok(session.database.submit("", [big, small, frame, marker]).success);
      const parts = session.open("").parts;

      const makeScene = (
        bodies: IAutoMoviePartScene["bodies"],
        body: string,
        extra: Partial<IAutoMoviePartScene> = {},
      ): IAutoMoviePartScene => ({
        space: { type: "space", id: "empty", places: [] },
        bodies,
        body,
        seconds: 1,
        bindings: [],
        attachments: [],
        statements: [],
        request: { ports: ["origin"], controls: [] },
        ...extra,
      });

      // (a) Single 2.0 m body at origin and translated to (+1000, -500, +2500) m produce identical local-extent tolerance.
      for (const pos of [{ x: 0, y: 0, z: 0 }, { x: 1000, y: -500, z: 2500 }]) {
        const res = parts.scene(makeScene([{
          id: "b",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "big" },
          start: { in: { type: "world" }, place: { position: pos, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        }], "b"));
        assert.ok(res.success, JSON.stringify(res.success ? [] : res.errors));
        res.value.close();
      }
      assert.deepEqual(observed[0], { distance: 0.01, angle: 0.5, time: 0.001 });
      assert.deepEqual(observed[1], observed[0]);

      // (b) Multi-body scene (2.0 m + 0.05 m) protects the smaller body at 0.5% of 0.05 m = 0.00025 m.
      const multi = parts.scene(makeScene([
        {
          id: "b",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "big" },
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
        {
          id: "s",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "small" },
          start: { in: { type: "world" }, place: { position: { x: 3, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      ], "b"));
      assert.ok(multi.success, JSON.stringify(multi.success ? [] : multi.errors));
      multi.value.close();
      assert.deepEqual(observed[2], { distance: 0.00025, angle: 0.5, time: 0.001 });

      // (c) Zero-extent body inside an owner space with a 0.4 m feature derives distance = 0.005 * 0.4 = 0.002 m.
      const ownerSpace = parts.scene(makeScene(
        [{
          id: "g",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "ghost" },
          start: { in: { type: "world" }, place: { position: { x: 500, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        }],
        "g",
        {
          space: {
            type: "space",
            id: "owned",
            places: [{
              name: "fixture",
              frame: { xyz: [100, 0, 0], xyzw: [0, 0, 0, 1] },
              use: { part: { type: "reference", target: "part-model", id: "marker" } },
            }],
          },
        },
      ));
      assert.ok(ownerSpace.success, JSON.stringify(ownerSpace.success ? [] : ownerSpace.errors));
      ownerSpace.value.close();
      assert.deepEqual(observed[3], { distance: 0.002, angle: 0.5, time: 0.001 });

      // (d) Zero-extent body in an empty space with omitted tolerance reports a missing finding (no arbitrary 1 m fallback).
      const missingRef = parts.scene(makeScene([{
        id: "g",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "ghost" },
        start: { in: { type: "world" }, place: { position: { x: 500, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }], "g"));
      assert.equal(missingRef.success, false);
      assert.equal(missingRef.value, null);
      assert.ok(
        missingRef.errors.some((e) => e.kind === "missing" && e.domain === "compiler" && e.segments[0] === "tolerance"),
        JSON.stringify(missingRef.errors),
      );

      // (e) Zero-extent body in an empty space WITH explicit tolerance succeeds and preserves exact caller constraint.
      const explicitZero = parts.scene(makeScene(
        [{
          id: "g",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "ghost" },
          start: { in: { type: "world" }, place: { position: { x: 500, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        }],
        "g",
        { tolerance: { distance: 0.0005, angle: 0.05, time: 0.001 } },
      ));
      assert.ok(explicitZero.success, JSON.stringify(explicitZero.success ? [] : explicitZero.errors));
      explicitZero.value.close();
      assert.deepEqual(observed[4], { distance: 0.0005, angle: 0.05, time: 0.001 });
    } finally {
      session.database.close();
    }
  });

  test("visual-policy default cuts real curve knots on a curved turning part-scene while keeping nonzero error <= 0.5 deg and <= 0.5% local extent", () => {
    const bodyExtent: number = 2.0;
    const radius: number = 4.0;
    const duration: number = 1;
    const motionCapture: IAutoMovieStagedMotion[] = [];

    const runWith = (
      tolerance: IAutoMovieTolerance | undefined,
      shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
    ) => {
      motionCapture.length = 0;
      const session = createSession({ capacity: 0 }, {
        ...productionServices,
        staging(registry, host) {
          const open = productionServices.staging(registry, host);
          return (request) => {
            const staging = open(request);
            return {
              ...staging,
              compile(props) {
                const res = staging.compile(props);
                if (res.value) motionCapture.push(res.value.motion);
                return res;
              },
            };
          };
        },
      });
      try {
        assert.ok(session.database.submit("", [boxPartModel("carriage", bodyExtent, 0.5, 0.5)]).success);
        const parts = session.open("").parts;
        // Exact 180-degree circular turn of radius R = 4 m from `shift` heading +Z toward +X:
        // center C = (shift.x + R, shift.y, shift.z), P(theta) = (cx - R cos theta, shift.y, cz + R sin theta),
        // exact tangent attitude = yawQuaternion(degrees(theta)).
        const scene: IAutoMoviePartScene = {
          space: { type: "space", id: "track", places: [] },
          bodies: [{
            id: "car",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "carriage" },
            start: {
              in: { type: "world" },
              place: { position: shift, rotation: yawQuaternion(0) },
            },
          }],
          body: "car",
          seconds: duration,
          bindings: [],
          attachments: [],
          request: { ports: ["origin"], controls: [] },
          ...(tolerance !== undefined ? { tolerance } : {}),
          statements: [{
            type: "group",
            id: "arc",
            statements: [
              { type: "instant", id: "start", at: { type: "second", second: 0 } },
              { type: "instant", id: "end", at: { type: "second", second: duration } },
              {
                type: "path",
                id: "sweep",
                during: {
                  type: "interval",
                  from: { type: "instant", id: "start" },
                  to: { type: "instant", id: "end" },
                },
                pace: { type: "even", ramp: 0.25 },
                course: {
                  type: "route",
                  in: { type: "world" },
                  frame: { type: "body", body: "car" },
                  pieces: [{ kind: "turn", radius, angle: 180 }],
                  attitude: {
                    type: "along",
                    axis: { x: 0, y: 0, z: 1 },
                    upright: { x: 0, y: 1, z: 0 },
                  },
                },
              },
            ],
          }],
        };
        const played = parts.scene(scene);
        assert.ok(played.success, JSON.stringify(played.success ? [] : played.errors));
        try {
          const motion: IAutoMovieStagedMotion = motionCapture[0]!;
          assert.ok(motion !== undefined);
          const totalKnots: number = motion.curves.reduce((sum, c) => sum + c.times.length, 0);
          const cx: number = shift.x + radius;
          const cz: number = shift.z;
          let maxAngleErr: number = 0;
          let maxPosErr: number = 0;
          const samples: number[] = [0.11, 0.23, 0.37, 0.5, 0.63, 0.77, 0.89];
          for (const second of samples) {
            const world = played.value.world("car", second);
            assert.ok(world.success);
            const [px, py, pz] = world.value.frame.xyz;
            const dx: number = px - cx;
            const dz: number = pz - cz;
            const radialErr: number = AutoMovieGeometryMath.hypot(
              AutoMovieGeometryMath.hypot(dx, dz) - radius,
              py - shift.y,
            );
            const posErr: number =
              second === 0.5
                ? AutoMovieGeometryVector3.distance(
                    { x: px, y: py, z: pz },
                    { x: shift.x + radius, y: shift.y, z: shift.z + radius },
                  )
                : radialErr;
            if (posErr > maxPosErr) maxPosErr = posErr;

            const thetaRad: number = second === 0.5 ? Math.PI / 2 : Math.atan2(dz, -dx);
            const refQ: IAutoMovieQuaternion = yawQuaternion(AutoMovieGeometryMath.degrees(thetaRad));
            const [qx, qy, qz, qw] = world.value.frame.xyzw;
            const angleErr: number = shortestRotationErrorDegrees({ x: qx, y: qy, z: qz, w: qw }, refQ);
            if (angleErr > maxAngleErr) maxAngleErr = angleErr;
          }
          return { totalKnots, maxAngleErr, maxPosErr };
        } finally {
          played.value.close();
        }
      } finally {
        session.database.close();
      }
    };

    const legacyTight = runWith({ distance: 0.001, angle: 0.1, time: 0.001 });
    const visualDefault = runWith(undefined);
    const shiftedVisual = runWith(undefined, { x: 500, y: -200, z: 800 });
    const explicitTighter = runWith({ distance: 0.0005, angle: 0.05, time: 0.001 });

    // Visual default cuts real curve knots relative to legacy tight tolerance.
    assert.ok(
      visualDefault.totalKnots < legacyTight.totalKnots,
      `expected visual default knots (${visualDefault.totalKnots}) < legacy tight knots (${legacyTight.totalKnots})`,
    );
    // Nonzero approximation error occurs within the inclusive 0.5 deg / 0.5% policy.
    assert.ok(
      visualDefault.maxPosErr > 0 || visualDefault.maxAngleErr > 0,
      `expected nonzero approximation, got pos=${visualDefault.maxPosErr}, angle=${visualDefault.maxAngleErr}`,
    );
    assert.equal(checkVisualRotation({ errorDegrees: visualDefault.maxAngleErr }).passed, true);
    assert.equal(
      checkVisualPosition({ displacement: visualDefault.maxPosErr, referenceExtent: bodyExtent }).passed,
      true,
    );
    // Common world translation produces identical knot count and local error.
    assert.equal(shiftedVisual.totalKnots, visualDefault.totalKnots);
    assert.ok(Math.abs(shiftedVisual.maxAngleErr - visualDefault.maxAngleErr) < 1e-9);
    assert.ok(Math.abs(shiftedVisual.maxPosErr - visualDefault.maxPosErr) < 1e-9);
    // Explicit tighter caller tolerance is honored verbatim and achieves strictly tighter error.
    assert.ok(
      explicitTighter.maxPosErr <= 0.0005 && explicitTighter.maxAngleErr <= 0.05 &&
      (explicitTighter.maxPosErr < visualDefault.maxPosErr || explicitTighter.maxAngleErr < visualDefault.maxAngleErr),
      `expected explicit tighter error (${explicitTighter.maxPosErr} m, ${explicitTighter.maxAngleErr} deg) < visual default (${visualDefault.maxPosErr} m, ${visualDefault.maxAngleErr} deg)`,
    );
  });

  test("measures exact cylinder local AABB, skips root/extent scans when unneeded, enforces bare-pose clearance report, and preserves drawable motion on partial request errors", () => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const cylinderRig: IAutoMovieRig = {
      type: "rig",
      id: "cyl-rig",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0 }],
      links: [{
        id: "drum",
        mass: null,
        solids: [{
          kind: "cylinder",
          id: "c",
          material: "steel",
          radius: 1,
          halfLength: 1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
        }],
      }],
      joints: [],
    };
    const observedTolerances: IAutoMovieTolerance[] = [];
    let rigLinkReads: number = 0;
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            motion(props) {
              const decl = props.staging;
              assert.ok(typeof decl !== "string" && "tolerance" in decl);
              observedTolerances.push(decl.tolerance);
              return staging.motion(props);
            },
            compile(props) {
              const decl = props.staging;
              assert.ok(typeof decl !== "string" && "tolerance" in decl);
              observedTolerances.push(decl.tolerance);
              return staging.compile(props);
            },
          };
        };
      },
    });
    try {
      const big = boxPartModel("big-target", 4.0, 1.0, 1.0);
      assert.ok(session.database.submit("", [big, cylinderRig]).success);
      const parts = session.open("").parts;

      // 1. Axis-aligned cylinder (r=1, halfLength=1) has exact 2 m local span -> distance 0.01 m (not 2*sqrt(2)*0.005 = 0.01414 m)
      // alongside a larger 4 m target.
      const cylRes = parts.scene({
        space: { type: "space", id: "yard", places: [] },
        bodies: [
          {
            id: "target",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "big-target" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
          {
            id: "drum",
            fixed: true,
            rig: { type: "reference", target: "rig", id: "cyl-rig" },
            start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: still } },
          },
        ],
        body: "target",
        seconds: 1,
        bindings: [],
        attachments: [],
        statements: [],
        request: { ports: ["origin"], controls: [] },
      });
      assert.ok(cylRes.success, JSON.stringify(cylRes.success ? [] : cylRes.errors));
      cylRes.value.close();
      assert.deepEqual(observedTolerances[0], { distance: 0.01, angle: 0.5, time: 0.001 });

      // 2. Non-bare scene with explicit tolerance performs zero inline-rig root/extent scans.
      const countedRig: IAutoMovieRig = {
        ...cylinderRig,
        id: "counted-rig",
        get links() {
          ++rigLinkReads;
          return cylinderRig.links;
        },
      };
      const nonBare = parts.scene({
        space: { type: "space", id: "yard", places: [] },
        bodies: [
          {
            id: "target",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "big-target" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
          {
            id: "extra",
            fixed: true,
            rig: countedRig,
            start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: still } },
          },
        ],
        body: "target",
        seconds: 1,
        tolerance: { distance: 0.002, angle: 0.2, time: 0.001 },
        bindings: [],
        attachments: [],
        statements: [{
          type: "group",
          id: "mark",
          statements: [{ type: "instant", id: "t0", at: { type: "second", second: 0 } }],
        }],
        request: { ports: ["origin"], controls: [] },
      });
      assert.ok(nonBare.success);
      nonBare.value.close();
      // Only staging admission reads `countedRig.links`, never `stagePartScene`'s bare-root or default-extent scan.
      const nonBareReads: number = rigLinkReads;
      rigLinkReads = 0;
      const bareWithExplicit = parts.scene({
        space: { type: "space", id: "yard", places: [] },
        bodies: [
          {
            id: "target",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "big-target" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
          {
            id: "extra",
            fixed: true,
            rig: countedRig,
            start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: still } },
          },
        ],
        body: "target",
        seconds: 1,
        tolerance: { distance: 0.002, angle: 0.2, time: 0.001 },
        bindings: [],
        attachments: [],
        statements: [],
        request: { ports: ["origin"], controls: [] },
      });
      assert.ok(bareWithExplicit.success);
      bareWithExplicit.value.close();
      assert.ok(nonBareReads < rigLinkReads, `non-bare (${nonBareReads}) should do fewer rig link reads than bare (${rigLinkReads})`);

      // 3. Bare pose with non-null clearance must verify via full report (no silent pass) and retain drawable motion,
      // while clearance: null stays on the report-free motion path.
      const runs: string[] = [];
      using clearCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") runs.push(name);
        },
      });
      const box = boxPartModel("solid-box", 0.4, 0.4, 0.4);
      assert.ok(clearCompiler.parts.replace([box]).success);
      const bareNoClearance = clearCompiler.parts.stage({
        bodies: { a: "solid-box" },
        body: "a",
        seconds: 1,
        clearance: null,
        statements: [],
        request: { ports: ["origin"], controls: [] },
      });
      assert.ok(bareNoClearance.success);
      bareNoClearance.value.close();
      assert.equal(runs.filter((n) => n === "stagingCompilation.report").length, 0);

      runs.length = 0;
      const overlap = clearCompiler.parts.scene({
        space: { type: "space", id: "overlap", places: [] },
        bodies: [
          {
            id: "a",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "solid-box" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
          {
            id: "b",
            fixed: false,
            rig: { type: "reference", target: "part-model", id: "solid-box" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
        ],
        body: "a",
        seconds: 1,
        gravity: { x: 0, y: 0, z: 0 },
        clearance: { margin: 0.05 },
        bindings: [],
        attachments: [],
        statements: [],
        request: { ports: ["origin"], controls: [] },
      });
      assert.equal(overlap.success, false);
      assert.equal(overlap.value, null);
      assert.ok(overlap.motion !== undefined, "failed clearance scene must retain drawable motion");
      assert.ok(overlap.errors.length > 0, "failed clearance scene must report errors");
      assert.equal(runs.filter((n) => n === "stagingCompilation.played").length, 1);
      assert.equal(runs.filter((n) => n === "stagingCompilation.report").length, 1);

      // 4. Partial pose-request error (one unknown port beside a valid port) returns success: false with located error AND drawable motion.
      const partialReq = clearCompiler.parts.stage({
        bodies: { a: "solid-box" },
        body: "a",
        seconds: 1,
        statements: [],
        request: { ports: ["origin", "missingPort"], controls: [] },
      });
      assert.equal(partialReq.success, false);
      assert.equal(partialReq.value, null);
      assert.ok(partialReq.motion !== undefined, "partial pose-request error should still retain drawable motion");
      assert.ok(partialReq.errors.some((e) => e.kind === "reference" && e.value === "missingPort"));
    } finally {
      session.database.close();
    }
  });
});
