import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "../../../index";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

const POS_SCALE = 1000;
const ROT_SCALE = 32767;

/**
 * How far storing two turns can move the angle of the joint between them, degrees.
 *
 * Each of four components is off by half a step at most, so a unit quaternion by one
 * step, and the turn by twice the angle that this step spans. The axes of the joints
 * below are at right angles, so no angle takes more than the whole error.
 */
const STORED_ANGLE = 2 * 2 * Math.asin(1 / ROT_SCALE) / Q.DEG2RAD;

function worldToDisplay(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
}

function displayToWorld(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
}

function packFrames(
  frames: readonly (readonly { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion }[])[],
): Int16Array {
  const joints = frames[0]!.length;
  const out = new Int16Array(frames.length * joints * 7);
  let k = 0;
  for (const frame of frames) {
    for (const entry of frame) {
      out[k++] = Math.round(entry.position.x * POS_SCALE);
      out[k++] = Math.round(entry.position.y * POS_SCALE);
      out[k++] = Math.round(entry.position.z * POS_SCALE);
      const sign = entry.rotation.w < 0 ? -1 : 1;
      out[k++] = Math.round(sign * entry.rotation.x * ROT_SCALE);
      out[k++] = Math.round(sign * entry.rotation.y * ROT_SCALE);
      out[k++] = Math.round(sign * entry.rotation.z * ROT_SCALE);
      out[k++] = Math.round(sign * entry.rotation.w * ROT_SCALE);
    }
  }
  return out;
}

function readRot(playback: K.ISkeletonTrackPlayback, index: number): IAutoMovieQuaternion {
  const r = index * 4;
  return {
    x: playback.rotations[r]!,
    y: playback.rotations[r + 1]!,
    z: playback.rotations[r + 2]!,
    w: playback.rotations[r + 3]!,
  };
}

function readPos(playback: K.ISkeletonTrackPlayback, index: number): IAutoMovieVector3 {
  const p = index * 3;
  return {
    x: playback.positions[p]!,
    y: playback.positions[p + 1]!,
    z: playback.positions[p + 2]!,
  };
}

describe("prepareSkeletonTrackPlayback", () => {
  test("a stationary plant transfers the chord error to the moving root and preserves measured slides", () => {
    const specs = [{ parent: -1 }, { parent: 0, plants: [{ start: 0, end: 1 }] }];
    const values = Int16Array.from([
      0, 0, 0, 0, 0, 0, 32767, 1000, 0, 0, 0, 0, 0, 32767,
      1000, -1000, 0, 0, 0, 23170, 23170, 1000, 0, 0, 0, 0, 0, 32767,
    ]);
    const bind = () => K.prepareSkeletonTrackPlayback(specs, values, 14, 0, 2, 7, POS_SCALE,
      undefined, { fps: 1, frames: 2 });
    const fixed = bind();
    values[21] = 1100;
    const moving = bind();
    const padding = new Float64Array(2);
    fixed.intervalBounds(0, padding, new Float64Array(2));
    // The root follows a unit quarter-circle about the tip.
    assert.ok(padding[0]! >= 1 - Math.SQRT1_2);
    for (const t of [0.75, 0.25, 0.5, 0.75]) {
      fixed.pose(0, t);
      assert.ok(Math.hypot(fixed.positions[3]! - 1, fixed.positions[4]!) < 1e-12);
      moving.pose(0, t);
      assert.ok(Math.abs(moving.positions[0]! - t) < 1e-12);
      assert.ok(Math.abs(moving.positions[1]! + t) < 1e-12);
    }
  });

  test("a plant on a moving entry stays in its frame, whichever way the joints are stored", () => {
    // The deck slides 0.2 m along X and turns 60 degrees about Y. The foot stands
    // 1 m along the deck's X; the root above it swings by a quarter turn.
    const deck = (t: number) => ({ position: { x: 0.2 * t, y: 0, z: 0 }, rotation: { x: 0, y: Math.sin(t * Math.PI / 6), z: 0, w: Math.cos(t * Math.PI / 6) } });
    const foot = (t: number): IAutoMovieVector3 => ({ x: 0.2 * t + Math.cos(t * Math.PI / 3), y: 0, z: -Math.sin(t * Math.PI / 3) });
    for (const reflected of [false, true]) {
      const show = (p: IAutoMovieVector3): IAutoMovieVector3 => reflected ? { x: p.z, y: p.y, z: p.x } : p;
      const frames = [0, 1].map((t) => {
        const lean = t === 0 ? Q.identity() : { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
        const hip = V.add(foot(t), Q.rotateVector(lean, { x: 0, y: 1, z: 0 }));
        return [
          { position: show(hip), rotation: reflected ? worldToDisplay(lean) : lean },
          { position: show(foot(t)), rotation: Q.identity() },
          deck(t),
        ];
      });
      const bind = (plants?: K.IPlaybackJointSpec["plants"]) => K.prepareSkeletonTrackPlayback(
        [{ parent: -1, reflected }, { parent: 0, reflected, plants }], packFrames(frames), 21, 0, 2, 7, POS_SCALE, undefined, { fps: 1, frames: 2 });
      const held = bind([{ start: 0, end: 1, carrier: 2 }]);
      const loose = bind();
      const padding = new Float64Array(2);
      held.intervalBounds(0, padding, new Float64Array(2));
      for (const t of [0.25, 0.5, 0.75]) {
        held.pose(0, t);
        loose.pose(0, t);
        // Half a millimetre is stored at each end.
        assert.ok(V.distance(readPos(held, 1), show(foot(t))) < 1.5e-3, `${reflected} ${t}`);
        assert.ok(V.distance(readPos(loose, 1), show(foot(t))) > 0.05, `${reflected} ${t}`);
        const chord = V.add(V.scale(foot(0), 1 - t), V.scale(foot(1), t));
        assert.ok(V.distance(readPos(held, 1), show(chord)) <= padding[1]! + 1e-3, `${reflected} ${t}`);
      }
    }
  });

  test("a rider follows a plant on a carrier that is itself held, and two that carry each other keep their record", () => {
    // The mount's back swings about its planted hoof; the rider sits 0.5 m along it.
    const turn = (t: number): IAutoMovieQuaternion => ({ x: 0, y: 0, z: Math.sin(t * Math.PI / 6), w: Math.cos(t * Math.PI / 6) });
    const along = (t: number, metres: number): IAutoMovieVector3 => Q.rotateVector(turn(t), { x: metres, y: 0, z: 0 });
    const frames = [0, 1].map((t) => [
      { position: along(t, 0.5), rotation: turn(t) },
      { position: along(t, 1), rotation: turn(t) },
      { position: { x: 0, y: 0, z: 0 }, rotation: turn(t) },
    ]);
    const bind = (hoof: K.IPlaybackJointSpec["plants"], mount?: K.IPlaybackJointSpec["plants"]) => K.prepareSkeletonTrackPlayback([
      { parent: -1, plants: [{ start: 0, end: 1, carrier: 1 }] }, { parent: -1, plants: mount }, { parent: 1, plants: hoof },
    ], packFrames(frames), 21, 0, 2, 7, POS_SCALE, undefined, { fps: 1, frames: 2 });
    const held = bind([{ start: 0, end: 1 }]);
    held.pose(0, 0.5);
    assert.ok(V.distance(readPos(held, 0), along(0.5, 0.5)) < 1.5e-3);
    const circular = bind(undefined, [{ start: 0, end: 1, carrier: 0 }]);
    circular.pose(0, 0.5);
    for (const [index, metres] of [[0, 0.5], [1, 1]] as const)
      assert.ok(V.distance(readPos(circular, index), V.scale(V.add(along(0, metres), along(1, metres)), 0.5)) < 1e-3, `${index}`);
  });

  test("preserves small local turns and their sweep bound through an auxiliary link", () => {
    const position = { x: 0, y: 0, z: 0 };
    const frame = (z: number) => [
      { position, rotation: Q.identity() },
      { position, rotation: Q.identity() },
      { position, rotation: { x: 0, y: 0, z, w: Math.sqrt(1 - z * z) } },
    ];
    const playback = K.prepareSkeletonTrackPlayback([
      { parent: -1 },
      { parent: 0, constraint: { flexion: null, abduction: null, twist: null } },
      { parent: 1 },
    ], packFrames([frame(0), frame(4 / ROT_SCALE)]), 21, 0, 2, 7, POS_SCALE);
    const angle = 2 * Math.atan2(4, ROT_SCALE);
    for (const t of [0.999999, 0.5, 0.25, 0.5]) {
      playback.pose(0, t);
      const q = readRot(playback, 2);
      assert.ok(Math.abs(2 * Math.atan2(q.z, q.w) - t * angle) < 1e-12);
    }
    const turns = new Float64Array(3);
    playback.intervalBounds(0, new Float64Array(3), turns);
    assert.ok(turns[2]! >= angle);
  });

  test("interpolates custom non-humanoid 0/1/2-DOF joints with rotated axes and non-identity restRotation", () => {
    // Arbitrary orthonormal rotated basis (u, v, w) for a robotic arm.
    const u = V.normalize({ x: 1, y: 2, z: -1 });
    const v = V.normalize(V.cross(u, { x: 0, y: 0, z: 1 }));
    const w = V.normalize(V.cross(u, v));
    const customAxes: IAutoMovieJointAxes = {
      flexion: u,
      abduction: w,
      twist: v,
      twistPlacement: "distal",
    };
    const rest2Dof = Q.prepareAxisAngle(V.normalize({ x: 0.3, y: -0.7, z: 0.6 }))(37);
    const rest1Dof = Q.prepareAxisAngle(V.normalize({ x: -0.4, y: 0.5, z: 0.7 }))(-22);
    const rest0Dof = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45);

    const c2: IAutoMovieJointConstraint = {
      flexion: { min: -150, max: 150 },
      abduction: null,
      twist: { min: -120, max: 120 },
    };
    const c1: IAutoMovieJointConstraint = {
      flexion: { min: 0, max: 160 },
      abduction: null,
      twist: null,
    };
    const c0: IAutoMovieJointConstraint = {
      flexion: null,
      abduction: null,
      twist: null,
    };

    const specs: K.IPlaybackJointSpec[] = [
      { parent: -1, reflected: false }, // 0: root
      { parent: 0, axes: customAxes, constraint: c2, restRotation: rest2Dof, reflected: false }, // 1: 2-DOF
      { parent: 1, axes: customAxes, constraint: c1, restRotation: rest1Dof, reflected: false }, // 2: 1-DOF hinge
      { parent: 2, axes: customAxes, constraint: c0, restRotation: rest0Dof, reflected: false }, // 3: 0-DOF fixed
    ];

    const rotU = Q.prepareAxisAngle(u);
    const rotV = Q.prepareAxisAngle(v);
    const rotRoot = Q.prepareAxisAngle(V.normalize({ x: 1, y: 1, z: 0 }));

    const keyAngles = [
      { rootDeg: 10, phi2: 95, tau2: 70, phi1: 15 },
      { rootDeg: 40, phi2: 85, tau2: 50, phi1: 95 },
    ];
    const offsets = [
      { x: 0, y: 0, z: 0 },
      { x: 0.4, y: 0.1, z: -0.2 },
      { x: 0.3, y: -0.1, z: 0.15 },
      { x: 0.1, y: 0.05, z: 0.05 },
    ];

    const frames = keyAngles.map(({ rootDeg, phi2, tau2, phi1 }) => {
      const q0 = rotRoot(rootDeg);
      const p0 = { x: 0, y: 1, z: 0 };
      const q1 = Q.multiply(q0, Q.multiply(rest2Dof, Q.multiply(rotU(phi2), rotV(tau2))));
      const p1 = V.add(p0, Q.rotateVector(q0, offsets[1]!));
      const q2 = Q.multiply(q1, Q.multiply(rest1Dof, rotU(phi1)));
      const p2 = V.add(p1, Q.rotateVector(q1, offsets[2]!));
      const q3 = Q.multiply(q2, rest0Dof);
      const p3 = V.add(p2, Q.rotateVector(q2, offsets[3]!));
      return [
        { position: p0, rotation: q0 },
        { position: p1, rotation: q1 },
        { position: p2, rotation: q2 },
        { position: p3, rotation: q3 },
      ];
    });

    const values = packFrames(frames);
    const playback = K.prepareSkeletonTrackPlayback(specs, values, 4 * 7, 0, frames.length, 7, POS_SCALE);
    assert.equal(playback.hasConstrained, true);

    for (const t of [0.25, 0.5, 0.75]) {
      playback.pose(0, t);
      const q0 = readRot(playback, 0);
      const q1 = readRot(playback, 1);
      const q2 = readRot(playback, 2);
      const q3 = readRot(playback, 3);

      // 2-DOF joint: undo rest2Dof, verify zero off-manifold residual and exact linear (phi, tau).
      const rel1 = Q.multiply(Q.inverse(rest2Dof), Q.multiply(Q.inverse(q0), q1));
      const a1 = rel1.x * u.x + rel1.y * u.y + rel1.z * u.z;
      const b1 = rel1.x * v.x + rel1.y * v.y + rel1.z * v.z;
      const c1Val = rel1.x * w.x + rel1.y * w.y + rel1.z * w.z;
      const d1 = rel1.w;
      assert.ok(Math.abs(2 * (c1Val * d1 - a1 * b1)) < 1e-12, "2-DOF locked axis stays exact zero");
      const phi1Actual = Math.atan2(2 * (a1 * d1 + b1 * c1Val), d1 * d1 + b1 * b1 - a1 * a1 - c1Val * c1Val) / Q.DEG2RAD;
      const tau1Actual = Math.atan2(2 * (b1 * d1 + a1 * c1Val), d1 * d1 + a1 * a1 - b1 * b1 - c1Val * c1Val) / Q.DEG2RAD;
      assert.ok(Math.abs(phi1Actual - (95 - 10 * t)) <= STORED_ANGLE, `2-DOF phi=${phi1Actual}`);
      assert.ok(Math.abs(tau1Actual - (70 - 20 * t)) <= STORED_ANGLE, `2-DOF tau=${tau1Actual}`);

      // 1-DOF hinge: undo rest1Dof, verify zero b & c residuals and exact linear phi.
      const rel2 = Q.multiply(Q.inverse(rest1Dof), Q.multiply(Q.inverse(q1), q2));
      const a2 = rel2.x * u.x + rel2.y * u.y + rel2.z * u.z;
      const b2 = rel2.x * v.x + rel2.y * v.y + rel2.z * v.z;
      const c2Val = rel2.x * w.x + rel2.y * w.y + rel2.z * w.z;
      const d2 = rel2.w;
      assert.ok(Math.hypot(b2, c2Val) < 1e-12, "1-DOF hinge has zero off-axis drift");
      const hingeDeg = Math.atan2(2 * a2 * d2, d2 * d2 - a2 * a2) / Q.DEG2RAD;
      assert.ok(Math.abs(hingeDeg - (15 + 80 * t)) <= STORED_ANGLE, `1-DOF phi=${hingeDeg}`);

      // 0-DOF fixed joint: remains exact rest0Dof relative to parent.
      const rel3 = Q.multiply(Q.inverse(rest0Dof), Q.multiply(Q.inverse(q2), q3));
      assert.ok(Math.hypot(rel3.x, rel3.y, rel3.z) < 1e-12, "0-DOF fixed joint has zero drift");

      // Rigid bone length preserved down the whole chain.
      assert.ok(Math.abs(V.distance(readPos(playback, 0), readPos(playback, 1)) - V.length(offsets[1]!)) < 1e-3);
      assert.ok(Math.abs(V.distance(readPos(playback, 1), readPos(playback, 2)) - V.length(offsets[2]!)) < 1e-3);
      assert.ok(Math.abs(V.distance(readPos(playback, 2), readPos(playback, 3)) - V.length(offsets[3]!)) < 1e-3);
    }

    // Verify intervalBounds produces finite conservative bounds.
    const padding = new Float64Array(4);
    const turns = new Float64Array(4);
    const maxErr = playback.intervalBounds(0, padding, turns);
    assert.ok(Number.isFinite(maxErr) && maxErr > 0);
    for (let i = 0; i < 4; ++i) assert.ok(Number.isFinite(turns[i]!) && turns[i]! >= 0);
  });

  test("maintains live/decoded parity across 12, 24, and 30 Hz through 90-degree Human elbow crossing and preserves genuine source excursions", () => {
    const forearm = K.canonicalHumanoidPlaybackJoint("rightLowerArm")!;
    const hand = K.canonicalHumanoidPlaybackJoint("rightHand")!;
    const knee = K.canonicalHumanoidPlaybackJoint("leftLowerLeg")!;
    assert.ok(forearm && hand && knee);
    const decomposeForearm = K.prepareDecomposeJointRotation(
      forearm.axes,
      { abduction: { sign: -1, neutral: 0 } },
      { bone: "rightLowerArm", constraint: forearm.constraint },
    );
    const decomposeHand = K.prepareDecomposeJointRotation(
      hand.axes,
      undefined,
      { bone: "rightHand", constraint: hand.constraint },
    );

    const rotY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const rotX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    const rotZ = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });

    // Continuous live curve crossing 90° elbow flexion and 70° pronation over 0.5 s.
    const liveAt = (sec: number, badAbduction = 0) => {
      const s = sec / 0.5;
      const qUpper = Q.multiply(rotY(20 + 15 * s), rotX(-35 - 10 * s));
      const qElbowLocal = Q.multiply(
        Q.multiply(rotZ(-badAbduction), rotY(100 - 20 * s)),
        rotX(75 - 15 * s),
      );
      const qLower = Q.multiply(qUpper, qElbowLocal);
      const qHandLocal = Q.multiply(rotY(-25 + 10 * s), rotZ(45 - 10 * s));
      const qHand = Q.multiply(qLower, qHandLocal);
      return [
        { position: { x: 0, y: 1.3, z: 0 }, rotation: worldToDisplay(qUpper) },
        { position: { x: 0, y: 1.0, z: 0 }, rotation: worldToDisplay(qLower) },
        { position: { x: 0, y: 0.75, z: 0 }, rotation: worldToDisplay(qHand) },
      ];
    };

    const specs: K.IPlaybackJointSpec[] = [
      { parent: -1, reflected: true },
      { parent: 0, ...forearm, reflected: true },
      { parent: 1, ...hand, reflected: true },
    ];

    for (const fps of [12, 24, 30]) {
      const count = Math.round(0.5 * fps) + 1;
      const frames = Array.from({ length: count }, (_, f) => liveAt(f / fps));
      const packed = packFrames(frames);
      const playback = K.prepareSkeletonTrackPlayback(specs, packed, 3 * 7, 0, count, 7, POS_SCALE);
      // Sample dense query times including the exact 90° crossing at sec = 0.25.
      for (const sec of [0, 0.125, 0.25, 0.251, 0.375, 0.5]) {
        const frame = Math.min(count - 1, sec * fps);
        const lower = Math.floor(frame);
        const t = frame - lower;
        if (t === 0) playback.snap(lower);
        else playback.pose(lower, t);
        const qUpper = t === 0
          ? displayToWorld(Q.normalize({
              x: packed[lower * 21 + 3]! / ROT_SCALE,
              y: packed[lower * 21 + 4]! / ROT_SCALE,
              z: packed[lower * 21 + 5]! / ROT_SCALE,
              w: packed[lower * 21 + 6]! / ROT_SCALE,
            }))
          : displayToWorld(readRot(playback, 0));
        const qLower = displayToWorld(readRot(playback, 1));
        const qHand = displayToWorld(readRot(playback, 2));
        const elbow = decomposeForearm(Q.multiply(Q.inverse(qUpper), qLower));
        const wrist = decomposeHand(Q.multiply(Q.inverse(qLower), qHand));
        assert.ok(Math.abs(elbow.abduction) < 1e-6, `${fps} Hz elbow abduction=${elbow.abduction} at ${sec}s`);
        assert.ok(Math.abs(wrist.twist) < 1e-6, `${fps} Hz wrist twist=${wrist.twist} at ${sec}s`);
        const expectedFlex = 100 - 20 * (sec / 0.5);
        assert.ok(Math.abs(elbow.flexion - expectedFlex) <= STORED_ANGLE, `${fps} Hz flexion drift at ${sec}s`);
      }
    }

    // Genuine 5° off-manifold abduction is never masked (both near 90° and away from gimbal).
    const badFrames = [liveAt(0, 5), liveAt(0.5, 5)];
    const badPlayback = K.prepareSkeletonTrackPlayback(specs, packFrames(badFrames), 3 * 7, 0, 2, 7, POS_SCALE);
    badPlayback.pose(0, 0.5);
    const badElbow = decomposeForearm(
      Q.multiply(Q.inverse(displayToWorld(readRot(badPlayback, 0))), displayToWorld(readRot(badPlayback, 1))),
    );
    assert.ok(badElbow.abduction > 4.5, `expected preserved off-manifold abduction, got ${badElbow.abduction}`);
    badPlayback.snap(0);
    assert.equal(badPlayback.snapped[1], 0, "off-manifold keyframe must not be snapped onto the manifold");
  });

  test("locks unconstrained rigid auxiliary child bones to their parent so downstream constrained joints keep zero off-manifold drift", () => {
    const foot = K.canonicalHumanoidPlaybackJoint("rightFoot")!;
    const toes = K.canonicalHumanoidPlaybackJoint("rightToes")!;
    const decomposeToes = K.prepareDecomposeJointRotation(
      toes.axes,
      undefined,
      { bone: "rightToes", constraint: toes.constraint },
    );
    const rotX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    const rotY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const rotZ = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
    // Chain: lowerLeg (root) -> foot (2-DOF) -> rigidHelper (unconstrained, constant local) -> toes (1-DOF).
    const specs: K.IPlaybackJointSpec[] = [
      { parent: -1, reflected: true },
      { parent: 0, ...foot, reflected: true },
      { parent: 1, reflected: true }, // rigid auxiliary bone (e.g. midfoot) with no declared constraint
      { parent: 2, ...toes, reflected: true },
    ];
    const helperLocal = Q.identity();
    const buildFrame = (yawDeg: number, ankleFlex: number, ankleAbd: number, toeFlex: number) => {
      const qLeg = Q.multiply(rotY(yawDeg), rotX(25));
      const qFoot = Q.multiply(qLeg, Q.multiply(rotZ(ankleAbd), rotX(-ankleFlex)));
      const qHelper = Q.multiply(qFoot, helperLocal);
      const qToes = Q.multiply(qHelper, rotX(-toeFlex));
      return [
        { position: { x: 0, y: 0.45, z: 0 }, rotation: worldToDisplay(qLeg) },
        { position: { x: 0, y: 0.08, z: 0 }, rotation: worldToDisplay(qFoot) },
        { position: { x: 0, y: 0.04, z: 0.08 }, rotation: worldToDisplay(qHelper) },
        { position: { x: 0, y: 0.02, z: 0.16 }, rotation: worldToDisplay(qToes) },
      ];
    };
    const frames = [buildFrame(0, -10, -12, 5), buildFrame(35, 25, 18, 55)];
    const playback = K.prepareSkeletonTrackPlayback(specs, packFrames(frames), 4 * 7, 0, 2, 7, POS_SCALE);
    for (const t of [0.25, 0.5, 0.75]) {
      playback.pose(0, t);
      const qFoot = displayToWorld(readRot(playback, 1));
      const qHelper = displayToWorld(readRot(playback, 2));
      const qToes = displayToWorld(readRot(playback, 3));
      const helperRel = Q.multiply(Q.inverse(qFoot), qHelper);
      assert.ok(Math.hypot(helperRel.x, helperRel.y, helperRel.z) < 1e-4, "rigid helper stays locked to parent");
      const toeAngles = decomposeToes(Q.multiply(Q.inverse(qFoot), qToes));
      assert.ok(Math.abs(toeAngles.abduction) <= STORED_ANGLE, `toe abduction drifted: ${toeAngles.abduction}`);
      assert.ok(Math.abs(toeAngles.twist) <= STORED_ANGLE, `toe twist drifted: ${toeAngles.twist}`);
    }
  });
});
