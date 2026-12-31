import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { splitCurve } from "../curve-writing/splitCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { rootUnderMass } from "./rootUnderMass";

test("a held root retains the acceleration of a small bend in its mass path", (): void => {
  const { place } = carryBlock(true);
  checkBend(place);
});

test("a held root reads each pose once even when its mass path bends", (): void => {
  const flat = carryBlock(false);
  const bent = carryBlock(true);
  near(positionAt(flat.place, 0.05), 0, 1e-12, "still mass");
  assert.ok(flat.sweeps > 0);
  assert.equal(bent.sweeps, flat.sweeps, "a known centre adds no pose evaluations");
  // One read lists the original bends. Each pose then provides both mass and attitude.
  assert.equal(flat.reads, flat.sweeps + 1);
  assert.equal(bent.reads, bent.sweeps + 1);
  checkBend(bent.place);
});

test.each([8, 16])("%i independently rounded bends cost one pose fit per instant under a mass", (count) => {
  const bends = Array.from({ length: count }, (_, i) => 0.1 * (i + 1) / (count + 1));
  const flat = carryBlock(true, false, bends);
  const rounded = carryBlock(true, false, bends.flatMap((second) => [second, second + Number.EPSILON]));
  assert.equal(rounded.sweeps, flat.sweeps);
  assert.deepEqual(rounded.place, flat.place);
  checkBend(rounded.place);
});

test("a held root keeps the mass path across a change of moving load", (): void => {
  const { place } = carryBlock(true, true);
  checkBend(place, 0.1);
  for (const side of ["left", "right"] as const) {
    const values = new Float64Array(3);
    const rates = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, 0.1, side, values, rates);
    near(values[2]!, 0, 1e-12, "the load joins without moving the bearer");
    near(rates[2]!, 0, 1e-12, "the load's own motion leaves the bearer at rest");
  }
});

function positionAt(place: IAutoMovieStagedCurve, second: number): number {
  const values = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, "right", values, null);
  return values[0]!;
}

function checkBend(place: IAutoMovieStagedCurve, start: number = 0): void {
  // A 0.5 mm excursion with zero end rates is cubic on each half.
  // Central differences inside either cubic give the exact acceleration.
  const dt = 0.005;
  for (const [second, expected] of [[0.0125, 0.6], [0.0375, -0.6], [0.0625, -0.6], [0.0875, 0.6]] as const) {
    const t = second + start;
    const acceleration = (positionAt(place, t - dt) - 2 * positionAt(place, t) +
      positionAt(place, t + dt)) / (dt * dt);
    near(acceleration, expected, 1e-12, "acceleration at " + second);
  }
  near(positionAt(place, start + 0.05), 0.0005, 1e-12, "maximum excursion");
}

function carryBlock(bent: boolean, loaded: boolean = false, bends: readonly number[] = []): {
  readonly place: IAutoMovieStagedCurve;
  readonly reads: number;
  readonly sweeps: number;
} {
  const rig = createBlockRig({ id: "block", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  const interval = loaded ? { start: 0.1, end: 0.2 } : { start: 0, end: 0.1 };
  const before = { start: 0, end: interval.start };
  const whole = { start: 0, end: interval.end };
  return withTimed({
    ...TRIAL_SETTING,
    id: "support",
    end: atMoment("end"),
    bodies: [placeBody("bearer", rig), ...(loaded ? [placeBody("load", rig)] : [])],
    statements: [momentAt("start", 0), ...(loaded ? [momentAt("join", 0.1)] : []), momentAt("end", interval.end)],
  }, (timed: ITimed) => {
    let reads = 0;
    let sweeps = 0;
    const upright = standCurve("attitude", [0, 0, 0, 1], whole);
    const still = standCurve("place", [0, 1, 0], whole);
    const entry: IAutoMovieResolvedPieces = {
      interval: whole, holder: -1, body: 0, place: still,
      attitude: splitCurve(upright, bends), still: new Float64Array(),
      get coordinates(): IAutoMovieResolvedPieces["coordinates"] {
        ++reads;
        return [];
      },
    };
    const load: IAutoMovieResolvedPieces = {
      interval: whole, holder: -1, body: 1, attitude: upright, coordinates: [], still: new Float64Array(),
      place: lineCurve("place", 0, 0.2, [0, 1, 0.8], [0, 1, 1.2]),
    };
    const coefficients = new Float64Array(24);
    for (const offset of [0, 12]) {
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, offset, 0.05, offset === 0 ? 0 : 0.0005, 0, offset === 0 ? 0.0005 : 0, 0,
      );
      coefficients[offset + 4] = 1;
      if (loaded) {
        coefficients[offset + 8] = offset === 0 ? 0.5 : 0.55;
        coefficients[offset + 9] = 1;
      }
    }
    const centre: IAutoMovieStagedCurve = bent
      ? { kind: "place", width: 3, times: Float64Array.of(interval.start, interval.start + 0.05, interval.end), coefficients }
      : still;
    const bodies = loaded ? [0, 1] : [0];
    const result = rootUnderMass(
      {
        ...timed,
        passes: {
          ...timed.passes,
          sweepTree: (props) => {
            if (props.want.mass) ++sweeps;
            return timed.passes.sweepTree(props);
          },
        },
      },
      loaded ? [entry, load] : [entry],
      {
        body: 0, isLed: true, isAhead: false, until: interval.end,
        phases: [
          ...(loaded ? [{ phase: 0, interval: before, bodies: [0], contacts: [], burdens: [] }] : []),
          { phase: loaded ? 1 : 0, interval, bodies, contacts: [], burdens: [] },
        ],
      },
      [
        ...(loaded ? [{ phase: 0, interval: before, bodies: Int32Array.of(0), centre: still, load: null, mass: 2 }] : []),
        { phase: loaded ? 1 : 0, interval, bodies: Int32Array.from(bodies), centre, load: null, mass: 2 * bodies.length },
      ],
      () => true,
    );
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    return { place: result.value.place, reads, sweeps };
  });
}

test("a root under a mass that stands still answers the swing of a leg so exactly that the load stays under the mass", (): void => {
  const [trunk, leg, half, height, seconds]: readonly number[] = [98, 2, 0.5, 1.2, 0.2];
  const block = createBlockRig({ id: "trunk", mass: trunk!, half: { x: 0.2, y: 0.3, z: 0.4 }, sites: [] });
  const rig: IAutoMovieRig = {
    ...block,
    links: [...block.links, createBarLink({
      id: "leg", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: -2 * half!, z: 0 }, radius: 0.05, material: "surface", mass: leg!, centre: 0.5, gyration: 0.3,
    })],
    joints: [{
      id: "hip", parent: "trunkBody", child: "leg", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
    }],
  };
  const interval = { start: 0, end: seconds! };
  const centre = standCurve("place", [0, height!, 0], interval);
  withTimed({
    ...TRIAL_SETTING, tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001 }, id: "kick", end: atMoment("end"),
    bodies: [placeBody("horse", rig)], statements: [momentAt("start", 0), momentAt("end", seconds!)],
  }, (timed: ITimed): void => {
    const swing = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(swing, 0, seconds!, 0, 0, 60, 0);
    const lay = (place: IAutoMovieStagedCurve) => rootUnderMass(
      timed,
      [{
        interval, holder: -1, body: 0, place, attitude: standCurve("attitude", [0, 0, 0, 1], interval), still: Float64Array.of(0),
        coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(0, seconds!), coefficients: swing }],
      }],
      {
        body: 0, isLed: true, isAhead: false, until: seconds!,
        phases: [{
          phase: 0, interval, bodies: [0], burdens: [],
          contacts: [{
            moves: null,
            at: {
              relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
              corners: [{ x: 0, y: 0, z: 0 }],
            },
          }],
        }],
      },
      [{ phase: 0, interval, bodies: Int32Array.of(0), centre, load: null, mass: trunk! + leg! }],
      () => true,
    );
    const [result, again] = [lay(centre), lay(splitCurve(centre, [0.013, 0.057, 0.111]))];
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    // The way that the root has had so far moves nothing within the body, so its knots do not come back.
    assert.ok(again.success);
    assert.deepEqual(again.value, result.value);
    const arm: number = (leg! * half!) / (trunk! + leg!);
    for (let second: number = 0; second < seconds!; second += seconds! / 200) {
      const [angle, rate, change]: readonly number[] = (["cubicValue", "cubicRate", "cubicAcceleration"] as const).map(
        (read) => (AutoMovieGeometryCubicPieceOperations[read](swing, 0, second) * Math.PI) / 180);
      const [at, bend]: readonly number[] = ([0, 2] as const).map((order) => evaluateStagedCurve(result.value.place, second, order)[2]!);
      const wanted: number = arm * Math.sin(angle!);
      near(Math.abs(at!), Math.abs(wanted), 0.001, `place at ${second} s`);
      const own: number = arm * (change! * Math.cos(angle!) - rate! * rate! * Math.sin(angle!));
      // The load goes aside by the height of the mass for each fall that its acceleration is wrong by.
      near(((Math.sign(at! * wanted) || Math.sign(bend! * own)) * bend! - own) * (height! / 9.80665), 0, 0.001, `place of the load at ${second} s`);
    }
  });
});

test("resuming a spin carries both the length and tangent of the incoming quaternion", (): void => {
  for (const [x, y, z] of [[0, 1 / 64, 0], [-1 / 32, 0, 1 / 64]] as const) {
    const rig = createBlockRig({ id: "rotor", mass: 2, half: { x: 1, y: 0.3, z: 0.2 }, sites: [] });
    withTimed({
      ...TRIAL_SETTING,
      id: "spin",
      end: atMoment("end"),
      bodies: [placeBody("rotor", rig)],
      statements: [momentAt("start", 0), momentAt("cut", 1), momentAt("end", 2)],
    }, (timed: ITimed): void => {
      const interval = { start: 1, end: 2 };
      const centre = standCurve("place", [0, 0, 0], { start: 0, end: 2 });
      const attitude: IAutoMovieStagedCurve = {
        kind: "attitude", width: 4,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(0, x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 1, 0, 0, 0),
      };
      const entry: IAutoMovieResolvedPieces = {
        interval: { start: 0, end: 2 }, holder: -1, body: 0, place: centre,
        attitude, coordinates: [], still: new Float64Array(),
      };
      const fitted = rootUnderMass(
        { ...timed, begin: timed.schedule.seconds.indexOf(1) },
        [entry],
        {
          body: 0, isLed: true, isAhead: false, until: 2,
          phases: [{ phase: 1, interval, bodies: [0], contacts: [], burdens: [] }],
        },
        [{ phase: 1, interval, bodies: Int32Array.of(0), centre, load: null, mass: 2 }],
        () => false,
      );
      assert.ok(fitted.success, fitted.success ? "" : JSON.stringify(fitted.errors));
      const values = new Float64Array(4);
      const rates = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value.attitude, 1, "right", values, rates);
      // The incoming linear quaternion has nonzero radial and tangential rates here.
      const roundoff: number = 32 * Number.EPSILON;
      for (const [i, value] of [x, y, z, 1].entries()) {
        near(values[i]!, value, roundoff, "component at the cut");
        near(rates[i]!, i === 3 ? 0 : value, roundoff, "component derivative at the cut");
      }
    });
  }
});

test("fitted root attitude has near-zero contact torque at unloaded flight edges even under borne roll acceleration and flight spin", (): void => {
  const [leave, land, end]: readonly number[] = [0.65, 1.05, 1.55];
  const bar = (id: string, from: number, to: number) => createBarLink({
    id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.1, material: "surface", mass: 10, centre: 0.5, gyration: 0.3,
  });
  const rig: IAutoMovieRig = {
    type: "rig", id: "jumper",
    materials: [{ id: "surface", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 0.5), bar("foot", -0.3, 0)],
    joints: [{
      id: "hip", parent: "trunk", child: "foot", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }] },
    }],
    sites: [{
      id: "sole", material: "surface",
      surface: { type: "patch", outline: [{ x: -0.1, z: -0.25 }, { x: 0.1, z: -0.25 }, { x: 0.1, z: 0.25 }, { x: -0.1, z: 0.25 }] },
      on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: turnBy("x", 180) } },
    }],
  };
  withTimed({
    ...TRIAL_SETTING,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    id: "jump-edge-torque",
    end: atMoment("end"),
    bodies: [placeGround(), placeBody("jumper", rig, { place: { position: { x: 0, y: 0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } })],
    statements: [
      momentAt("begin", 0), momentAt("leave", leave), momentAt("land", land), momentAt("end", end),
      meetAt("stands", spanOf(atMoment("begin"), atMoment("leave")), onBody("ground", "floor"), onBody("jumper", "sole")),
      meetAt("lands", spanOf(atMoment("land"), atMoment("end")), onBody("ground", "floor"), onBody("jumper", "sole")),
    ],
  }, (timed: ITimed): void => {
    const q0: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const qLeave: IAutoMovieQuaternion = turnBy("z", 3);
    const qLand: IAutoMovieQuaternion = turnBy("z", -2);
    const coeffs = new Float64Array(3 * 16);
    const writeCubic = (piece: number, h: number, from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): void => {
      const f = [from.x, from.y, from.z, from.w];
      const t = [to.x, to.y, to.z, to.w];
      for (let c = 0; c < 4; ++c) {
        const d = t[c]! - f[c]!;
        coeffs[16 * piece + 4 * c] = f[c]!;
        coeffs[16 * piece + 4 * c + 1] = 0;
        coeffs[16 * piece + 4 * c + 2] = (3 * d) / (h * h);
        coeffs[16 * piece + 4 * c + 3] = (-2 * d) / (h * h * h);
      }
    };
    writeCubic(0, leave, q0, qLeave);
    writeCubic(1, land - leave, qLeave, qLand);
    writeCubic(2, end - land, qLand, q0);
    const interval = { start: 0, end };
    const centre = standCurve("place", [0, 0.4, 0], interval);
    const entry: IAutoMovieResolvedPieces = {
      body: 1, interval, holder: -1, place: centre,
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, leave, land, end), coefficients: coeffs },
      coordinates: [null], still: Float64Array.of(0),
    };
    const contactOf = (id: string) => ({
      moves: null,
      at: {
        relation: timed.staging.statements.findIndex(({ statement }) => statement.id === id),
        normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
        corners: [{ x: -0.1, y: 0, z: -0.25 }, { x: 0.1, y: 0, z: -0.25 }, { x: 0.1, y: 0, z: 0.25 }, { x: -0.1, y: 0, z: 0.25 }],
      },
    });
    const phaseAt = (from: number, to: number, contact: string | null) => ({
      phase: timed.schedule.phases.findIndex((one) => one.interval.start <= from && to <= one.interval.end),
      interval: { start: from, end: to }, bodies: [1], burdens: [],
      contacts: contact === null ? [] : [contactOf(contact)],
    });
    const phases = [phaseAt(0, leave, "stands"), phaseAt(leave, land, null), phaseAt(land, end, "lands")];
    const fitted = rootUnderMass(
      timed,
      [entry],
      { body: 1, isLed: true, isAhead: false, until: end, phases },
      phases.map(({ phase, interval: span }) => ({
        phase, interval: span, bodies: Int32Array.of(1), centre, load: null, mass: 20,
      })),
      () => false,
    );
    assert.ok(fitted.success, fitted.success ? "" : JSON.stringify(fitted.errors));
    // Measure fitted cubic angular acceleration directly at leave left and land right (same formula as readJumpSupport).
    const alphaZ = (curve: IAutoMovieStagedCurve, second: number, side: AutoMovieCompilerSide): number => {
      const { piece, seconds: dt } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, second, side);
      const read = (fn: typeof AutoMovieGeometryCubicPieceOperations.cubicValue): IAutoMovieQuaternion => ({
        x: fn(curve.coefficients, 16 * piece + 0, dt),
        y: fn(curve.coefficients, 16 * piece + 4, dt),
        z: fn(curve.coefficients, 16 * piece + 8, dt),
        w: fn(curve.coefficients, 16 * piece + 12, dt),
      });
      const q = read(AutoMovieGeometryCubicPieceOperations.cubicValue);
      const r = read(AutoMovieGeometryCubicPieceOperations.cubicRate);
      const a = read(AutoMovieGeometryCubicPieceOperations.cubicAcceleration);
      const norm = AutoMovieGeometryQuaternion.dot(q, q);
      const omegaZ = (2 / norm) * (r.z * q.w - q.z * r.w - (r.x * q.y - r.y * q.x));
      const accZ = (2 / norm) * (a.z * q.w - q.z * a.w - (a.x * q.y - a.y * q.x));
      return accZ - omegaZ * ((2 * AutoMovieGeometryQuaternion.dot(r, q)) / norm);
    };
    near(alphaZ(fitted.value.attitude, leave, "left"), 0, 1e-12, "fitted angular acceleration at 0.65 left");
    near(alphaZ(fitted.value.attitude, land, "right"), 0, 1e-12, "fitted angular acceleration at 1.05 right");
  });
});

test("rootUnderMass keeps exact zero acceleration across a same-body phase seam with root-origin mass", (): void => {
  const rig = createBlockRig({ id: "block", mass: 20, half: { x: 0.1, y: 0.05, z: 0.3 }, sites: [] });
  const whole = { start: 0, end: 1 };
  const first = { start: 0, end: 0.5 };
  const second = { start: 0.5, end: 1 };
  withTimed({
    ...TRIAL_SETTING,
    id: "same-body-seam",
    end: atMoment("end"),
    bodies: [placeBody("block", rig)],
    statements: [momentAt("begin", 0), momentAt("mid", 0.5), momentAt("end", 1)],
  }, (timed: ITimed): void => {
    const upright = standCurve("attitude", [0, 0, 0, 1], whole);
    const place0 = lineCurve("place", 0, 0.5, [0, 0.52, 0], [0.02, 0.52, 0]);
    // Introduce a tiny 1e-5 m pose discrepancy between phases for the same single body;
    // seamBlends must only blend when carried body membership changes, not across same-body seams.
    const place1 = lineCurve("place", 0.5, 1, [0.02 + 1e-5, 0.52, 0], [0.04, 0.52, 0]);
    const mass0 = lineCurve("place", 0, 0.5, [0, 0.52, 0], [0.02, 0.52, 0]);
    const mass1 = lineCurve("place", 0.5, 1, [0.02, 0.52, 0], [0.04, 0.52, 0]);
    const entries: readonly IAutoMovieResolvedPieces[] = [
      { interval: first, holder: -1, body: 0, place: place0, attitude: upright, coordinates: [], still: new Float64Array() },
      { interval: second, holder: -1, body: 0, place: place1, attitude: upright, coordinates: [], still: new Float64Array() },
    ];
    const fitted = rootUnderMass(
      timed,
      entries,
      {
        body: 0, isLed: true, isAhead: false, until: 1,
        phases: [
          { phase: 0, interval: first, bodies: [0], contacts: [], burdens: [] },
          { phase: 1, interval: second, bodies: [0], contacts: [], burdens: [] },
        ],
      },
      [
        { phase: 0, interval: first, bodies: Int32Array.of(0), centre: mass0, load: null, mass: 20 },
        { phase: 1, interval: second, bodies: Int32Array.of(0), centre: mass1, load: null, mass: 20 },
      ],
      () => false,
    );
    assert.ok(fitted.success, fitted.success ? "" : JSON.stringify(fitted.errors));
    const readRightAcc = (curve: IAutoMovieStagedCurve): number[] => {
      const { piece, seconds: dt } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, 0.5, "right");
      return [0, 1, 2].map((axis) =>
        AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, 12 * piece + 4 * axis, dt),
      );
    };
    assert.deepEqual(readRightAcc(fitted.value.place), readRightAcc(mass1), "no spurious seam-blend acceleration at same-body phase seam");
  });
});
