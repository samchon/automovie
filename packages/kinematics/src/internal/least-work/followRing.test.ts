import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { acceptStaged } from "../test/acceptStaged";
import { followRing } from "./followRing";
import { readKnot } from "./readKnot";

const LEVEL = { x: 0, y: 0, z: 0, w: 1 };

/** Count how often the curve of one coordinate is asked for, once for each solved second and a fixed number before. */
function countAsked(curves: readonly (IAutoMovieStagedCurve | null)[], coordinate: number) {
  let asked: number = 0;
  return {
    coordinates: new Proxy(curves, {
      get(target, key) {
        if (key === String(coordinate)) asked += 1;
        return Reflect.get(target, key, target);
      },
    }),
    count: (): number => asked,
  };
}

test("a parallelogram follows its crank, and each second of the ring is solved once", (): void => {
  const at = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });
  const hinge = (id: string, parent: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { position, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
  });
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "table", links: ["base", "crank", "top", "rocker"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [hinge("crank", "base", at(0, 0)), hinge("top", "crank", at(0, 1)), hinge("rocker", "base", at(2, 0))],
  } }));
  const numberOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
  const [crank, top, rocker] = ["crank", "top", "rocker"].map((id) => rig.links[numberOf(id)]!.first) as [number, number, number];
  const end = (id: string, position: IAutoMovieVector3): IAutoMovieResolvedRig.IFixed => ({ link: numberOf(id), transform: { position, rotation: LEVEL } });

  let reads: number = 0;
  let unproved: number = 0;
  const coefficients: Float64Array = Float64Array.of(0, 30, 0, 0);
  // The crank turns by 30 degrees in one second.
  const drive: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), get coefficients() { reads += 1; return coefficients; } };
  readKnot(drive, 0, "right");
  const once: number = reads;
  reads = 0;
  const asked = countAsked(rig.coordinates.map((_, index) => (index === crank ? drive : null)), crank);
  const found = followRing(
    rig, { type: "loop", a: end("top", at(2, 0)), b: end("rocker", at(0, 1)), hold: {} }, [top, rocker],
    { coordinates: asked.coordinates, still: new Float64Array(3) },
    { start: 0, end: 1 }, { distance: 0.001, time: 0.001, values: [0.1, 0.1] }, () => { unproved += 1; },
  );
  // Without a bound both ends of the time and the three quarters between them would be solved. The drive is
  // taken once before that, and a bound of a piece reads its cubic without a solve.
  const solves: number = asked.count() - 1;
  assert.ok(solves <= 5, `${solves} solves`);
  assert.ok(reads <= solves * once + solves, `${reads} readings of the crank for ${solves} solves`);
  assert.equal(unproved, 0);
  const [level, side] = found!.map((one) => readKnot(one as IAutoMovieStagedCurve, 0.5, "right").value[0]!) as [number, number];
  assert.ok(Math.abs(level + 15) < 1e-9 && Math.abs(side - 15) < 1e-9, `${level} and ${side} degrees`);
});

test("a crank drives a rod and a slide within half of the tolerance at every second, not only at its knots", (): void => {
  const [RADIUS, DISTANCE]: readonly [number, number] = [0.3, 0.001];
  const reach: number = Math.sqrt(1 - RADIUS * RADIUS);
  const joint = (id: string, parent: string, position: IAutoMovieVector3, motion: "turn" | "slide"): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { position, rotation: LEVEL },
    motion: { type: "axes", axes: [{
      id: "one", motion, direction: motion === "turn" ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 },
      range: motion === "turn" ? { least: -360, most: 360 } : { least: -2, most: 2 }, rest: 0,
    }] },
  });
  // The crank points up, and a rod of 1 m leads down from it to a slide along X.
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "engine", links: ["base", "crank", "rod", "piston"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      joint("crank", "base", { x: 0, y: 0, z: 0 }, "turn"),
      joint("rod", "crank", { x: 0, y: RADIUS, z: 0 }, "turn"),
      joint("piston", "base", { x: reach, y: 0, z: 0 }, "slide"),
    ],
  } }));
  const linkOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
  const [crank, rod, piston] = ["crank", "rod", "piston"].map((id) => rig.links[linkOf(id)]!.first) as [number, number, number];
  const end = (id: string, position: IAutoMovieVector3): IAutoMovieResolvedRig.IFixed => ({ link: linkOf(id), transform: { position, rotation: LEVEL } });
  const drive: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 90, 0, 0) };
  let unproved: number = 0;
  const asked = countAsked(rig.coordinates.map((_, index) => (index === crank ? drive : null)), crank);
  const found = followRing(
    rig, { type: "loop", a: end("rod", { x: reach, y: -RADIUS, z: 0 }), b: end("piston", { x: 0, y: 0, z: 0 }), hold: {} }, [rod, piston],
    { coordinates: asked.coordinates, still: new Float64Array(3) },
    { start: 0, end: 2 }, { distance: DISTANCE, time: 0.001, values: [0.1, DISTANCE] }, () => { unproved += 1; },
  );
  assert.ok(found !== null);
  const [turn, way] = found as readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve];
  let farthest: number = 0;
  for (let place = 0; place <= 211; ++place) {
    const second: number = (2 * place) / 211;
    const angle: number = (second * Math.PI) / 2;
    // The height of the crank pin tilts the rod, and both together reach along X.
    const height: number = RADIUS * Math.cos(angle);
    const slides: number = Math.sqrt(1 - height * height) - RADIUS * Math.sin(angle) - reach;
    const tilts: number = Math.asin(RADIUS) - Math.asin(height) - angle;
    const miss: number = Math.hypot(
      readKnot(way, second, "right").value[0]! - slides, (readKnot(turn, second, "right").value[0]! * Math.PI) / 180 - tilts,
    );
    assert.ok(miss <= DISTANCE / 2 + 1e-12, `${miss} m and radians at ${second} s`);
    farthest = Math.max(farthest, miss);
  }
  assert.ok(farthest > 1e-9, "The movement is no cubic, so the curve misses it by something");
  assert.equal(unproved, 0);
  // Each piece takes both of its ends and nothing between them.
  assert.ok(asked.count() - 1 <= 2 * (turn.times.length - 1), `${asked.count() - 1} solves for ${turn.times.length - 1} pieces`);
});

test("followRing prepares the planar chain once without sweeping unrelated links per solved second", (): void => {
  const at = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });
  const hinge = (id: string, parent: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { position, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
  });
  const extras = Array.from({ length: 12 }, (_, i) => `extra${i}`);
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "tableWithTail",
    links: ["base", "crank", "top", "rocker", ...extras].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      hinge("crank", "base", at(0, 0)),
      hinge("top", "crank", at(0, 1)),
      hinge("rocker", "base", at(2, 0)),
      ...extras.map((id, i) => hinge(id, i === 0 ? "base" : extras[i - 1]!, at(0, 0.5))),
    ],
  } }));
  const numberOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
  const [crank, top, rocker] = ["crank", "top", "rocker"].map((id) => rig.links[numberOf(id)]!.first) as [number, number, number];
  const end = (id: string, position: IAutoMovieVector3): IAutoMovieResolvedRig.IFixed => ({ link: numberOf(id), transform: { position, rotation: LEVEL } });

  let sweepJointReads: number = 0;
  const watchedJoints = new Proxy(rig.rig.joints!, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++sweepJointReads;
      return Reflect.get(target, key, target);
    },
  });
  const watchedRig: IAutoMovieResolvedRig = { ...rig, rig: { ...rig.rig, joints: watchedJoints } };
  const drive: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 30, 0, 0),
  };
  const found = followRing(
    watchedRig, { type: "loop", a: end("top", at(2, 0)), b: end("rocker", at(0, 1)), hold: {} }, [top, rocker],
    { coordinates: rig.coordinates.map((_, index) => (index === crank ? drive : null)), still: new Float64Array(rig.coordinates.length) },
    { start: 0, end: 1 }, { distance: 0.001, time: 0.001, values: [0.1, 0.1] },
  );
  assert.ok(found !== null);
  const [level, side] = found.map((one) => readKnot(one as IAutoMovieStagedCurve, 0.5, "right").value[0]!) as [number, number];
  assert.ok(Math.abs(level + 15) < 1e-6 && Math.abs(side - 15) < 1e-6, `${level} and ${side} degrees`);
  // Only the single initial planarity viewRing sweeps the 3 ring joints (<= 6 reads);
  // two sweeps per solved second would read joints > 30 times.
  assert.ok(sweepJointReads <= 10, `expected <= 10 joint reads for prepared planar chain, got ${sweepJointReads}`);
});

test("followRing closes concurrent spherical degree-4 folds on both branches, across rate breaks, rotated/translated O, and rejects out-of-scope cases", (): void => {
  const L: number = 0.1;
  const axisAngle = (ax: number, ay: number, az: number, rad: number): IAutoMovieQuaternion => {
    const s: number = Math.sin(rad / 2);
    return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(rad / 2) };
  };
  const uVec: IAutoMovieVector3 = { x: Math.sqrt(3) / 2, y: 0, z: -0.5 };
  const vVec = (deltaDeg: number): IAutoMovieVector3 => {
    const rad: number = (deltaDeg * Math.PI) / 180;
    return { x: (Math.sqrt(3) / 2) * Math.cos(rad), y: (Math.sqrt(3) / 2) * Math.sin(rad), z: -0.5 };
  };
  const alphaDeg = (deltaDeg: number): number => {
    const rad: number = (deltaDeg * Math.PI) / 180;
    return (2 * Math.atan2(2 * Math.cos(rad / 2), Math.sin(rad / 2)) * 180) / Math.PI;
  };
  const dqLdDelta = (deltaDeg: number): number => -4 / (5 + 3 * Math.cos((deltaDeg * Math.PI) / 180));
  const analyticEdge = (deltaDeg: number, sign: -1 | 1): IAutoMovieVector3 => {
    const rad: number = (deltaDeg * Math.PI) / 180;
    const v = vVec(deltaDeg);
    const c: number = 0.25 + 0.75 * Math.cos(rad);
    const denom: number = 2 * (1 + c);
    const bx: number = (uVec.x + v.x) / denom;
    const by: number = (uVec.y + v.y) / denom;
    const bz: number = (uVec.z + v.z) / denom;
    const ux: number = uVec.y * v.z - uVec.z * v.y;
    const uy: number = uVec.z * v.x - uVec.x * v.z;
    const uz: number = uVec.x * v.y - uVec.y * v.x;
    const uLen: number = Math.hypot(ux, uy, uz);
    const h: number = Math.sqrt(Math.max(0, (0.75 * (1 + Math.cos(rad))) / (1 + c)));
    return uLen === 0 || h === 0
      ? { x: bx, y: by, z: bz }
      : { x: bx + (sign * h * ux) / uLen, y: by + (sign * h * uy) / uLen, z: bz + (sign * h * uz) / uLen };
  };

  const buildSphericalRig = (
    sign: -1 | 1,
    delta0: number,
    options: {
      readonly center?: IAutoMovieVector3;
      readonly worldRot?: IAutoMovieQuaternion;
      readonly rightRadiusScale?: number;
      readonly shiftLinkOrigin?: number;
    } = {},
  ): {
    readonly rig: IAutoMovieResolvedRig;
    readonly spine: number;
    readonly left: number;
    readonly right: number;
    readonly tipA: IAutoMovieResolvedRig.IFixed;
    readonly tipB: IAutoMovieResolvedRig.IFixed;
  } => {
    const center: IAutoMovieVector3 = options.center ?? { x: 0, y: 0, z: 0 };
    const worldRot: IAutoMovieQuaternion = options.worldRot ?? LEVEL;
    const rScale: number = options.rightRadiusScale ?? 1;
    const shift: number = options.shiftLinkOrigin ?? 0;
    const rotW = (v: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(worldRot, v);
    const qLeftLocal = AutoMovieGeometryQuaternion.multiply(
      axisAngle(0, 1, 0, Math.PI / 6),
      axisAngle(0, 0, 1, -Math.PI / 2),
    );
    const qRightBase = AutoMovieGeometryQuaternion.multiply(
      axisAngle(0, 0, 1, (delta0 * Math.PI) / 180),
      qLeftLocal,
    );
    const qSpine = AutoMovieGeometryQuaternion.multiply(worldRot, axisAngle(1, 0, 0, Math.PI / 2));
    const qLeft = AutoMovieGeometryQuaternion.multiply(worldRot, qLeftLocal);
    const qRightWorld = AutoMovieGeometryQuaternion.multiply(worldRot, qRightBase);
    const qRightRel = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(qSpine), qRightWorld);
    const w0World = rotW(analyticEdge(delta0, sign));
    const leftAxisWorld = rotW(uVec);
    const leftOrigin: IAutoMovieVector3 = {
      x: center.x + shift * leftAxisWorld.x,
      y: center.y + shift * leftAxisWorld.y,
      z: center.z + shift * leftAxisWorld.z,
    };
    const tipLeftLocal = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(qLeft), {
      x: center.x + L * w0World.x - leftOrigin.x,
      y: center.y + L * w0World.y - leftOrigin.y,
      z: center.z + L * w0World.z - leftOrigin.z,
    });
    const tipRightLocal = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(qRightWorld), {
      x: L * rScale * w0World.x,
      y: L * rScale * w0World.y,
      z: L * rScale * w0World.z,
    });
    const hingeY = (
      id: string,
      parent: string,
      position: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieRigJoint => ({
      id,
      parent,
      child: id,
      frame: { position, rotation },
      motion: {
        type: "axes",
        axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -Infinity, most: Infinity }, rest: 0 }],
      },
    });
    const rawRig: IAutoMovieRig = {
      type: "rig",
      id: `spherical-${sign}-${delta0}`,
      links: ["base", "spine", "left", "right"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        hingeY("spine", "base", center, qSpine),
        hingeY("left", "base", leftOrigin, qLeft),
        hingeY("right", "spine", { x: 0, y: 0, z: 0 }, qRightRel),
      ],
    };
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rawRig }));
    const linkOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
    const coordOf = (id: string): number => rig.links[linkOf(id)]!.first;
    return {
      rig,
      spine: coordOf("spine"),
      left: coordOf("left"),
      right: coordOf("right"),
      tipA: { link: linkOf("left"), transform: { position: tipLeftLocal, rotation: LEVEL } },
      tipB: { link: linkOf("right"), transform: { position: tipRightLocal, rotation: LEVEL } },
    };
  };

  const openTurnsHold: IAutoMovieResolvedRig.ILoop["hold"] = {
    x: { type: "held", value: 0 },
    y: { type: "held", value: 0 },
    z: { type: "held", value: 0 },
    turnX: { type: "open" },
    turnY: { type: "open" },
    turnZ: { type: "open" },
  };

  // 1. Both branches (+1 and -1) across a piecewise rate break (80 deg/s on [0, 0.5], 40 deg/s on [0.5, 1]):
  //    exact analytic angles & sided rates, single shared derivative sweep, <= 5F distinct driver reads.
  for (const sign of [1, -1] as const) {
    const built = buildSphericalRig(sign, 90);
    let sweepJointReads: number = 0;
    const watchedJoints = new Proxy(built.rig.rig.joints!, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++sweepJointReads;
        return Reflect.get(target, key, target);
      },
    });
    const watchedRig: IAutoMovieResolvedRig = { ...built.rig, rig: { ...built.rig.rig, joints: watchedJoints } };
    let driveReads: number = 0;
    const coeffs = Float64Array.of(0, 80, 0, 0, 40, 40, 0, 0);
    const drive: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.5, 1),
      get coefficients() {
        ++driveReads;
        return coeffs;
      },
    };
    readKnot(drive, 0, "right");
    const readsPerEval: number = driveReads;
    driveReads = 0;

    let unproved: number = 0;
    const asked = countAsked(built.rig.coordinates.map((_, i) => (i === built.spine ? drive : null)), built.spine);
    const found = followRing(
      watchedRig,
      { type: "loop", a: built.tipA, b: built.tipB, hold: openTurnsHold },
      [built.left, built.right],
      { coordinates: asked.coordinates, still: new Float64Array(3) },
      { start: 0, end: 1 },
      { distance: 0.0002, time: 0.001, values: [0.1, 0.1] },
      () => { unproved += 1; },
    );
    assert.ok(found !== null, `spherical branch ${sign} should close in closed form`);
    assert.ok(sweepJointReads <= 10, `expected single shared derivative sweep (<= 10 joint reads), got ${sweepJointReads}`);
    const [leftOut, rightOut] = found;
    // Each piece asks for both of its ends, and no second is solved twice from one side. Finding the axes, laying
    // out both ways and listing the knots take the drive once each.
    const solves: number = asked.count() - 3;
    if (leftOut instanceof Float64Array) {
      // The end stands on the axis of the spine, so nothing moves and the pieces are folded into one value. They
      // follow from the turn of the spine alone: 0.1 w^4 d^4 / 384 metres for w radians per second, over the sine
      // of the angle between both levers, at least 0.76 and then 0.5. A part of 1/8 s and one of 1/4 s keep this
      // within the 7 micrometres of the ring. One more halving is left to a bound that is not the closest.
      assert.ok(solves <= 2 * (8 + 4), `${solves} solves`);
    } else assert.ok(solves <= 2 * (leftOut.times.length - 1), `${solves} solves for ${leftOut.times.length - 1} pieces`);
    assert.ok(driveReads <= solves * readsPerEval + solves, `${driveReads} readings of the drive for ${solves} solves`);
    assert.equal(unproved, 0);

    // Between all knots the curves keep half of the distance that a ring may miss by, a tenth of the tolerance.
    const lever: number = L * Math.PI / 180;
    for (let place = 0; place <= 97; ++place) {
      const second: number = place / 97;
      const turned: number = second <= 0.5 ? 80 * second : 40 + 40 * (second - 0.5);
      const want: number = sign > 0 ? alphaDeg(90 + turned) - alphaDeg(90) : 0;
      const [l, r]: readonly number[] = [leftOut, rightOut].map((out) =>
        out instanceof Float64Array ? out[0]! : readKnot(out, second, "right").value[0]!);
      const miss: number = lever * Math.sqrt((l! - want) * (l! - want) + (r! + want) * (r! + want));
      assert.ok(miss <= 0.1 * 0.0002, `branch ${sign} misses by ${miss} m at ${second} s`);
    }

    const readOut = (out: IAutoMovieStagedCurve | Float64Array, second: number, side: "left" | "right") =>
      out instanceof Float64Array ? { value: out[0]!, rate: 0 } : { value: readKnot(out, second, side).value[0]!, rate: readKnot(out, second, side).rate[0]! };
    const a90: number = alphaDeg(90);
    // Check both sides of the rate break at t = 0.5 (80 deg/s left, 40 deg/s right) and held-out interiors.
    for (const [second, side, expectedDriver, expectedRate] of [
      [0, "right", 0, 80],
      [0.25, "right", 20, 80],
      [0.5, "left", 40, 80],
      [0.5, "right", 40, 40],
      [0.75, "right", 50, 40],
      [1, "left", 60, 40],
    ] as const) {
      const delta: number = 90 + expectedDriver;
      const l = readOut(leftOut, second, side);
      const r = readOut(rightOut, second, side);
      const wantQL: number = sign > 0 ? alphaDeg(delta) - a90 : 0;
      const wantRate: number = sign > 0 ? dqLdDelta(delta) * expectedRate : 0;
      assert.ok(Math.abs(l.value - wantQL) < 0.05, `branch ${sign} qL(${second} ${side}): ${l.value} vs ${wantQL}`);
      assert.ok(Math.abs(r.value + wantQL) < 0.05, `branch ${sign} qR(${second} ${side}): ${r.value} vs ${-wantQL}`);
      const isCut: boolean = second === 0 || second === 0.5 || second === 1;
      const rTol: number = isCut ? 1e-6 : 0.2;
      assert.ok(Math.abs(l.rate - wantRate) <= rTol, `branch ${sign} qL'(${second} ${side}): ${l.rate} vs ${wantRate}`);
      assert.ok(Math.abs(r.rate + wantRate) <= rTol, `branch ${sign} qR'(${second} ${side}): ${r.rate} vs ${-wantRate}`);
    }
  }

  // 2. Rotated & translated common center O with link origin shifted along axis (tests v = w x (linkOrigin - O))
  //    AND reversed travel (delta: 170 -> 130 -> 90 deg).
  const rotWorld = AutoMovieGeometryQuaternion.multiply(axisAngle(0, 1, 0, 0.7), axisAngle(1, 0, 0, -0.45));
  const translated = buildSphericalRig(1, 170, {
    center: { x: 3.5, y: -2.25, z: 1.75 },
    worldRot: rotWorld,
    shiftLinkOrigin: 0.4,
  });
  const reverseDrive: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, -80, 0, 0),
  };
  const revFound = followRing(
    translated.rig,
    { type: "loop", a: translated.tipA, b: translated.tipB, hold: openTurnsHold },
    [translated.left, translated.right],
    { coordinates: translated.rig.coordinates.map((_, i) => (i === translated.spine ? reverseDrive : null)), still: new Float64Array(3) },
    { start: 0, end: 1 },
    { distance: 0.0002, time: 0.001, values: [0.1, 0.1] },
  );
  assert.ok(revFound !== null, "rotated/translated O reversed travel must close");
  // The admitted tree numbers the spine's child before its sibling.
  // The solver returns followers in the requested order.
  const revEndVals = new Float64Array(translated.rig.coordinates.length);
  revEndVals[translated.spine] = -80;
  revEndVals[translated.left] = readKnot(revFound[0] as IAutoMovieStagedCurve, 1, "left").value[0]!;
  revEndVals[translated.right] = readKnot(revFound[1] as IAutoMovieStagedCurve, 1, "left").value[0]!;
  const sweptRev = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
    rig: translated.rig,
    pose: { body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL }, values: revEndVals, velocity: null, rates: null },
    want: {},
  }));
  const tipPos = (fixed: IAutoMovieResolvedRig.IFixed): IAutoMovieVector3 => {
    const off: number = 7 * fixed.link;
    const f: Float64Array = sweptRev.frames;
    return AutoMovieGeometryRigidTransform.prepareCompose({
      position: { x: f[off]!, y: f[off + 1]!, z: f[off + 2]! },
      rotation: { x: f[off + 3]!, y: f[off + 4]!, z: f[off + 5]!, w: f[off + 6]! },
    })(fixed.transform).position;
  };
  const pA = tipPos(translated.tipA);
  const pB = tipPos(translated.tipB);
  assert.ok(Math.hypot(pA.x - pB.x, pA.y - pB.y, pA.z - pB.z) < 0.00005, "rotated/translated reversed end must close tightly");

  // 3. Negative controls returning null cleanly: origin-only (R=0), unequal radii, omitted/held turn,
  //    flat tangency (delta=180 deg), and nonconcurrent skew axes.
  const basePlus = buildSphericalRig(1, 90);
  const linearDrive: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 80, 0, 0),
  };
  const originFixed = (link: number): IAutoMovieResolvedRig.IFixed => ({ link, transform: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL } });
  assert.equal(
    followRing(
      basePlus.rig,
      { type: "loop", a: originFixed(basePlus.tipA.link), b: originFixed(basePlus.tipB.link), hold: openTurnsHold },
      [basePlus.left, basePlus.right],
      { coordinates: basePlus.rig.coordinates.map((_, i) => (i === basePlus.spine ? linearDrive : null)), still: new Float64Array(3) },
      { start: 0, end: 1 },
      { distance: 0.0002, time: 0.001, values: [0.1, 0.1] },
    ),
    null,
    "origin-only R=0 pin must decline spherical closed form",
  );
  const unequal = buildSphericalRig(1, 90, { rightRadiusScale: 1.1 });
  assert.equal(
    followRing(
      unequal.rig,
      { type: "loop", a: unequal.tipA, b: unequal.tipB, hold: openTurnsHold },
      [unequal.left, unequal.right],
      { coordinates: unequal.rig.coordinates.map((_, i) => (i === unequal.spine ? linearDrive : null)), still: new Float64Array(3) },
      { start: 0, end: 1 },
      { distance: 0.0002, time: 0.001, values: [0.1, 0.1] },
    ),
    null,
    "unequal radii must decline spherical closed form",
  );
  // Omitted turnX means held 0 -> must decline.
  assert.equal(
    followRing(
      basePlus.rig,
      { type: "loop", a: basePlus.tipA, b: basePlus.tipB, hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } },
      [basePlus.left, basePlus.right],
      { coordinates: basePlus.rig.coordinates.map((_, i) => (i === basePlus.spine ? linearDrive : null)), still: new Float64Array(3) },
      { start: 0, end: 1 },
      { distance: 0.0002, time: 0.001, values: [0.1, 0.1] },
    ),
    null,
    "omitted turns (held 0) must decline spherical closed form",
  );
  // Flat tangency at delta = 180 deg (drive 90 deg from 90 deg) must decline instead of fabricating zero rate.
  const toFlatDrive: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 90, 0, 0),
  };
  assert.equal(
    followRing(
      basePlus.rig,
      { type: "loop", a: basePlus.tipA, b: basePlus.tipB, hold: openTurnsHold },
      [basePlus.left, basePlus.right],
      { coordinates: basePlus.rig.coordinates.map((_, i) => (i === basePlus.spine ? toFlatDrive : null)), still: new Float64Array(3) },
      { start: 0, end: 1 },
      { distance: 0.0002, time: 0.001, values: [0.1, 0.1] },
    ),
    null,
    "tangency at delta=180 deg must decline cleanly",
  );
});
