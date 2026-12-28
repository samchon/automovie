import {
  AutoMovieGeometryMath,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTolerance,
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
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import { defaultPartSceneTolerance } from "./defaultPartSceneTolerance";

/** Independent closed-form normalized arc fraction for a symmetric constant-jerk `even` pace from rest to rest. */
function evenPaceFraction(second: number, duration: number, ramp: number): number {
  if (second <= 0) return 0;
  if (second >= duration) return 1;
  if (second > duration / 2) return 1 - evenPaceFraction(duration - second, duration, ramp);
  const speed: number = 1 / (duration - ramp);
  const half: number = ramp / 2;
  const jerk: number = (4 * speed) / (ramp * ramp);
  if (second <= half) return (jerk * second * second * second) / 6;
  if (second <= ramp) {
    const u: number = second - half;
    const s1: number = (jerk * half * half * half) / 6;
    const v1: number = (jerk * half * half) / 2;
    const a1: number = jerk * half;
    return s1 + v1 * u + (a1 * u * u) / 2 - (jerk * u * u * u) / 6;
  }
  return (speed * ramp) / 2 + speed * (second - ramp);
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
          tip: { frame: { xyz: [width / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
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

describe("AutoMovieGeometryTolerance bounds and stagePartScene visual defaults", () => {
  test("enforces canonical inclusive 0.5 deg shortest orientation, 0.5% local position, and 0.5% size bounds with zero-reference and translation invariance", () => {
    assert.deepEqual(AutoMovieGeometryTolerance.POLICY, {
      maxRotationDegrees: 0.5,
      maxRelativePosition: 0.005,
      maxRelativeSize: 0.005,
    });
    // 1. Rotation: below, at (inclusive), above, antipodal double-cover, and composed end result.
    const ref45: IAutoMovieQuaternion = yawQuaternion(45);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(yawQuaternion(45.499), ref45), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(yawQuaternion(45.5), ref45), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(yawQuaternion(45.501), ref45), false);
    assert.equal(AutoMovieGeometryTolerance.withinRotation({ x: 0, y: 0, z: 0, w: 0 }, ref45), false);

    // Equivalent orientation (-q vs q) has exact zero shortest orientation error.
    assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(negateQuaternion(ref45), ref45), 0);
    const antipodalAtLimit: IAutoMovieQuaternion = negateQuaternion(yawQuaternion(45.5));
    assert.ok(Math.abs(AutoMovieGeometryTolerance.rotationErrorDegrees(antipodalAtLimit, ref45) - 0.5) < 1e-12);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(antipodalAtLimit, ref45), true);
    assert.equal(
      AutoMovieGeometryTolerance.withinRotation(negateQuaternion(yawQuaternion(45.51)), ref45),
      false,
    );

    // Composed end result: two 0.249° steps compose to 0.498° <= 0.5° (pass); two 0.251° steps compose to 0.502° > 0.5° (fail).
    const stepPass = yawQuaternion(0.249);
    const composedPass = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(ref45, stepPass),
      stepPass,
    );
    assert.equal(AutoMovieGeometryTolerance.withinRotation(composedPass, ref45), true);
    const stepFail = yawQuaternion(0.251);
    const composedFail = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(ref45, stepFail),
      stepFail,
    );
    assert.equal(AutoMovieGeometryTolerance.withinRotation(composedFail, ref45), false);

    // 2. Local position: below, at (inclusive), above, zero-extent refusal, and world-origin invariance.
    const extent: number = 2.0;
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.equal(AutoMovieGeometryTolerance.positionTolerance(extent), 0.01);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0.0099, y: 0, z: 0 }, origin, extent), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0.01, y: 0, z: 0 }, origin, extent), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0.0101, y: 0, z: 0 }, origin, extent), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(origin, origin, 0), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(origin, origin, -1), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(origin, origin, -1, 0.2), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(origin, origin, NaN, 0.2), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0.001, y: 0, z: 0 }, origin, 0, 0.2), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0.00101, y: 0, z: 0 }, origin, 0, 0.2), false);
    // Optional overrides can tighten, never relax beyond canonical 0.5 deg / 0.005 bounds.
    assert.equal(AutoMovieGeometryTolerance.withinRotation(yawQuaternion(45.51), ref45, 5), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0.011, y: 0, z: 0 }, origin, extent, undefined, 0.05), false);

    // Common world translation by (+10000, -5000, +8000) m leaves local displacement and verdict invariant.
    const shift: IAutoMovieVector3 = { x: 10000, y: -5000, z: 8000 };
    const localRef: IAutoMovieVector3 = { x: 0.3, y: 0.4, z: -0.2 };
    const localAbove: IAutoMovieVector3 = { x: 0.3 + 0.012, y: 0.4, z: -0.2 };
    const shiftedRef: IAutoMovieVector3 = AutoMovieGeometryVector3.add(localRef, shift);
    const shiftedAbove: IAutoMovieVector3 = AutoMovieGeometryVector3.add(localAbove, shift);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(localAbove, localRef, extent), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(shiftedAbove, shiftedRef, extent), false);

    // 3. Size: below, at (inclusive), above, negative reference magnitude, and zero reference handling.
    assert.equal(AutoMovieGeometryTolerance.sizeTolerance(2.0), 0.01);
    assert.equal(AutoMovieGeometryTolerance.withinSize(1.9901, 2.0), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(2.01, 2.0), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(2.0101, 2.0), false);
    assert.equal(AutoMovieGeometryTolerance.withinSize(-2.01, -2.0), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(0, 0), false);
    assert.equal(AutoMovieGeometryTolerance.withinSize(0, 0, 0), false);
    assert.equal(AutoMovieGeometryTolerance.withinSize(0.001, 0, 0.2), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(0.00101, 0, 0.2), false);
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
          request: { ports: ["origin", "tip"], controls: [] },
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
          let maxTipErr: number = 0;
          // Compare exact same-instant position, yaw orientation, and composed tip-port displacement
          // across endpoints, ramps, cruise, and midpoint against the closed-form S-curve reference.
          const samples: number[] = [0, 0.11, 0.23, 0.37, 0.5, 0.63, 0.77, 0.89, 1.0];
          for (const second of samples) {
            const thetaRad: number = Math.PI * evenPaceFraction(second, duration, 0.25);
            const refPos: IAutoMovieVector3 = {
              x: cx - radius * Math.cos(thetaRad),
              y: shift.y,
              z: cz + radius * Math.sin(thetaRad),
            };
            const refQ: IAutoMovieQuaternion = yawQuaternion(AutoMovieGeometryMath.degrees(thetaRad));
            const refTip: IAutoMovieVector3 = {
              x: refPos.x + (bodyExtent / 2) * Math.cos(thetaRad),
              y: refPos.y,
              z: refPos.z - (bodyExtent / 2) * Math.sin(thetaRad),
            };
            const world = played.value.world("car", second);
            assert.ok(world.success);
            const [px, py, pz] = world.value.frame.xyz;
            const actualPos: IAutoMovieVector3 = { x: px, y: py, z: pz };
            const posErr: number = AutoMovieGeometryTolerance.positionError(actualPos, refPos);
            if (posErr > maxPosErr) maxPosErr = posErr;

            const [qx, qy, qz, qw] = world.value.frame.xyzw;
            const actualQ: IAutoMovieQuaternion = { x: qx, y: qy, z: qz, w: qw };
            const angleErr: number = AutoMovieGeometryTolerance.rotationErrorDegrees(actualQ, refQ);
            if (angleErr > maxAngleErr) maxAngleErr = angleErr;

            const pose = played.value.sample(second);
            assert.ok(pose.success);
            const tipPort = pose.value.ports.tip;
            assert.ok(tipPort !== undefined);
            const [lx, ly, lz] = tipPort.xyz;
            const worldTip: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint({
              position: actualPos,
              rotation: actualQ,
            })({ x: lx, y: ly, z: lz });
            const tipErr: number = AutoMovieGeometryTolerance.positionError(worldTip, refTip);
            if (tipErr > maxTipErr) maxTipErr = tipErr;
          }
          return { totalKnots, maxAngleErr, maxPosErr, maxTipErr };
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
    // Nonzero approximation error occurs within the inclusive 0.5 deg / 0.5% policy (including composed tip displacement).
    assert.ok(
      visualDefault.maxPosErr > 0 || visualDefault.maxAngleErr > 0,
      `expected nonzero approximation, got pos=${visualDefault.maxPosErr}, angle=${visualDefault.maxAngleErr}`,
    );
    assert.ok(visualDefault.maxAngleErr <= AutoMovieGeometryTolerance.POLICY.maxRotationDegrees);
    assert.ok(visualDefault.maxPosErr <= AutoMovieGeometryTolerance.positionTolerance(bodyExtent));
    assert.ok(
      visualDefault.maxTipErr <= AutoMovieGeometryTolerance.positionTolerance(bodyExtent),
      `expected composed tip error (${visualDefault.maxTipErr} m) <= ${AutoMovieGeometryTolerance.positionTolerance(bodyExtent)} m`,
    );
    // Common world translation produces identical knot count and local error.
    assert.equal(shiftedVisual.totalKnots, visualDefault.totalKnots);
    assert.ok(Math.abs(shiftedVisual.maxAngleErr - visualDefault.maxAngleErr) < 1e-9);
    assert.ok(Math.abs(shiftedVisual.maxPosErr - visualDefault.maxPosErr) < 1e-9);
    assert.ok(Math.abs(shiftedVisual.maxTipErr - visualDefault.maxTipErr) < 1e-9);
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

  test("bounds default distance tolerance by finite slide travel and catch activation thresholds on a 1 m housing", () => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const port = (x: number, y: number, z: number) => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      accepts: "both" as const,
    });
    const latchedBox: IAutoMoviePartModel = {
      type: "part-model",
      id: "latched-housing",
      root: {
        part: {
          type: "assembly",
          base: "shell",
          uses: {
            shell: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 1.0, height: 0.4, depth: 0.5 },
                  weight: { type: "measured", kg: 5 },
                  material: "steel",
                },
                ports: {
                  origin: port(0, 0, 0),
                  hinge: port(0, 0.2, 0.25),
                },
              },
            },
            door: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 1.0, height: 0.4, depth: 0.02 },
                  weight: { type: "measured", kg: 2 },
                  material: "steel",
                },
                ports: {
                  hinge: port(0, 0.2, 0),
                  latchMount: port(0, 0, 0.01),
                },
              },
            },
            button: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.05, height: 0.02, depth: 0.01 },
                  weight: { type: "measured", kg: 0.05 },
                  material: "plastic",
                },
                ports: {
                  base: port(0, 0, 0),
                },
              },
            },
          },
          joins: {
            doorHinge: {
              type: "hinge",
              from: { use: "shell", name: "hinge" },
              to: { use: "door", name: "hinge" },
              range: [0, 90],
              home: 0,
            },
            latch: {
              type: "slide",
              from: { use: "door", name: "latchMount" },
              to: { use: "button", name: "base" },
              range: [0, 0.005],
              home: 0,
            },
          },
          ports: {
            origin: { use: "shell", name: "origin" },
          },
          controls: {
            doorHinge: { joint: "doorHinge" },
            latch: { joint: "latch" },
          },
          rig: {
            couplings: [{
              type: "sum",
              id: "doorHingeCatch",
              terms: [{ coordinate: { of: "doorHinge" }, factor: 1 }],
              range: { least: 0, most: 0 },
              while: [
                { coordinate: { of: "doorHinge" }, range: { least: 0, most: 0 } },
                { coordinate: { of: "latch" }, range: { least: 0, most: 0.0025 } },
              ],
            }],
          },
        },
      },
    };
    const hingeOnlyBox: IAutoMoviePartModel = {
      type: "part-model",
      id: "hinge-only-housing",
      root: {
        part: {
          type: "assembly",
          base: "shell",
          uses: {
            shell: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 1.0, height: 0.4, depth: 0.5 },
                  weight: { type: "measured", kg: 5 },
                  material: "steel",
                },
                ports: { origin: port(0, 0, 0), hinge: port(0, 0.2, 0.25) },
              },
            },
            door: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 1.0, height: 0.4, depth: 0.02 },
                  weight: { type: "measured", kg: 2 },
                  material: "steel",
                },
                ports: { hinge: port(0, 0.2, 0) },
              },
            },
          },
          joins: {
            doorHinge: {
              type: "hinge",
              from: { use: "shell", name: "hinge" },
              to: { use: "door", name: "hinge" },
              range: [0, 90],
              home: 0,
            },
          },
          ports: { origin: { use: "shell", name: "origin" } },
          controls: { doorHinge: { joint: "doorHinge" } },
        },
      },
    };

    const compiledLatched = AutoMovieGeometryModel.assemblePart({
      id: latchedBox.id,
      root: latchedBox.root,
    });
    assert.ok(compiledLatched.success, JSON.stringify(compiledLatched.success ? [] : compiledLatched.errors));
    const compiledHingeOnly = AutoMovieGeometryModel.assemblePart({
      id: hingeOnlyBox.id,
      root: hingeOnlyBox.root,
    });
    assert.ok(compiledHingeOnly.success);
    const emptySpace = { occurrences: [], openings: [], ways: [] };

    // 1. Latched 1 m housing bounds distance by 0.5% of the 0.005 m slide travel (2.5e-5 m),
    //    well inside the 0.25 * 0.0025 m catch-transition cap (6.25e-4 m), without over-tightening
    //    the catch margin by an extra 0.5% factor; hinge-only 1 m housing retains 0.5% of 1.0 m = 0.005 m.
    const latchedTol = defaultPartSceneTolerance({
      partModels: [compiledLatched.value],
      rigs: [],
      space: emptySpace,
    });
    assert.ok(latchedTol !== null);
    assert.ok(
      Math.abs(latchedTol.distance - AutoMovieGeometryTolerance.positionTolerance(0.005)) <= 1e-12,
      `got ${latchedTol.distance}`,
    );
    assert.equal(latchedTol.angle, 0.5);

    // Positive control for catch-transition cap: a 0.4 m slide (0.5% = 2 mm) with a 2 mm catch threshold
    // caps distance at 0.25 * 2 mm = 0.5 mm (preserving the state transition without tightening to 10 um).
    const longSlideCatchTol = defaultPartSceneTolerance({
      partModels: [],
      rigs: [{
        links: [
          {
            id: "base",
            mass: null,
            solids: [{
              kind: "box",
              id: "b",
              material: "steel",
              halfExtents: { x: 0.5, y: 0.2, z: 0.2 },
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
            }],
          },
          { id: "slider", mass: null, solids: [] },
          { id: "door", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "draw",
            parent: "base",
            child: "slider",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: still },
            motion: {
              type: "axes",
              axes: [{ id: "z", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 0.4 }, rest: 0 }],
            },
          },
          {
            id: "door",
            parent: "base",
            child: "door",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: still },
            motion: {
              type: "axes",
              axes: [{ id: "y", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 90 }, rest: 0 }],
            },
          },
        ],
        couplings: [{
          type: "sum",
          id: "drawCatch",
          terms: [{ coordinate: { of: "door" }, factor: 1 }],
          range: { least: 0, most: 0 },
          while: [
            { coordinate: { of: "door" }, range: { least: 0, most: 0 } },
            { coordinate: { of: "draw" }, range: { least: 0, most: 0.002 } },
          ],
        }],
      }],
      space: emptySpace,
    });
    assert.ok(longSlideCatchTol !== null);
    assert.ok(Math.abs(longSlideCatchTol.distance - 0.0005) <= 1e-12, `got ${longSlideCatchTol.distance}`);
    assert.equal(longSlideCatchTol.angle, 0.5);

    const hingeTol = defaultPartSceneTolerance({
      partModels: [compiledHingeOnly.value],
      rigs: [],
      space: emptySpace,
    });
    assert.ok(hingeTol !== null);
    assert.ok(Math.abs(hingeTol.distance - 0.005) <= 1e-12, `got ${hingeTol.distance}`);
    assert.equal(hingeTol.angle, 0.5);

    // 2. End-to-end staging through compiler.parts.scene: pressing the 5 mm latch releases the catch
    //    and opens the door to 45 deg at t = 2; pulling without pressing the latch still fails with doorHingeCatch.
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([latchedBox]).success);
    const runKeys = (keys: readonly Readonly<Record<string, number>>[]) =>
      compiler.parts.scene({
        space: { type: "space", id: "room", places: [] },
        body: "box",
        bodies: [{
          id: "box",
          rig: { type: "reference", target: "part-model", id: "latched-housing" },
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        }],
        bindings: [],
        attachments: [],
        seconds: keys.length - 1,
        request: { ports: [], controls: ["doorHinge", "latch"] },
        statements: [{
          type: "group",
          id: "motion",
          statements: [
            ...keys.map((_, second) => ({
              type: "instant" as const,
              id: `k${second}`,
              at: { type: "second" as const, second },
            })),
            {
              type: "keys",
              id: "move",
              body: "box",
              pace: { type: "keyed" },
              keys: keys.map((values, i) => ({
                at: { type: "instant", id: `k${i}` },
                values: Object.entries(values).map(([of, value]) => ({ of, value })),
              })),
            },
          ],
        }],
      });

    const released = runKeys([
      { doorHinge: 0, latch: 0 },
      { doorHinge: 0, latch: 0.005 },
      { doorHinge: 45, latch: 0.005 },
    ]);
    assert.ok(released.success, JSON.stringify(released.success ? [] : released.errors));
    try {
      const at1 = released.value.sample(1);
      const at2 = released.value.sample(2);
      assert.ok(at1.success && at2.success);
      const latchBound: number = AutoMovieGeometryTolerance.positionTolerance(0.005);
      assert.ok(Math.abs(at1.value.values.latch! - 0.005) <= latchBound, `latch at 1: ${at1.value.values.latch}`);
      assert.ok(Math.abs(at2.value.values.doorHinge! - 45) <= 0.5, `doorHinge at 2: ${at2.value.values.doorHinge}`);
      assert.ok(Math.abs(at2.value.values.latch! - 0.005) <= latchBound, `latch at 2: ${at2.value.values.latch}`);
    } finally {
      released.value.close();
    }

    const blocked = runKeys([
      { doorHinge: 0, latch: 0 },
      { doorHinge: 45, latch: 0 },
    ]);
    try {
      assert.equal(blocked.success, false);
      assert.ok(
        blocked.errors.some(({ kind, reason }) => kind === "missed" && reason.includes("doorHingeCatch")),
        JSON.stringify(blocked.errors),
      );
    } finally {
      blocked.value?.close();
    }
  });
});
