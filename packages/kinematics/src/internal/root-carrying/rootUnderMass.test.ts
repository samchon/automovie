import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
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
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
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

function carryBlock(bent: boolean, loaded: boolean = false): {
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
      attitude: upright, still: new Float64Array(),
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
