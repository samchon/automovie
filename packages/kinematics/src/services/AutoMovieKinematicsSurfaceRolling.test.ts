import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieQuaternion, IAutoMovieRig, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";
import { AutoMovieKinematicsSurfaceRolling } from "./AutoMovieKinematicsSurfaceRolling";

describe("A round surface that rolls", (): void => {
  const DEGREE: number = 180 / Math.PI;
  const { fromAxisAngleVector, multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const about = (axis: IAutoMovieVector3, radians: number): IAutoMovieQuaternion => fromAxisAngleVector(AutoMovieGeometryVector3.scale(axis, radians));
  const near = (value: number, wanted: number, error: number, name: string = ""): void => assert.ok(Math.abs(value - wanted) <= error, `${name}: ${value} in place of ${wanted}`);
  const apart = (one: IAutoMovieVector3, other: IAutoMovieVector3): number => AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(one, other));
  /** The greatest way of a corner of a unit cube between two attitudes. */
  const twisted = (one: IAutoMovieQuaternion, other: IAutoMovieQuaternion): number =>
    Math.max(...[{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((axis) => apart(rotateVector(one, axis), rotateVector(other, axis))));
  /** The attitude of the site of a wheel whose hub is at rest. */
  const LAID: IAutoMovieQuaternion = { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  interface IDrive {
    /** The rig that rolls. Its site is `tread`. */
    readonly rig: IAutoMovieRig;

    /** Its root over 2 seconds. */
    readonly place: playStated.ICurve;
    readonly attitude?: playStated.ICurve;

    /** Factors of the powers of time in its hub, degrees. */
    readonly hub?: readonly number[];

    /** Whether it is the first side. */
    readonly first?: boolean;
  }
  const drive = ({ rig, place, attitude = [0, 0, 0, 1], hub = [0], first = false }: IDrive) => {
    const [ground, tread]: readonly IAutoMovieFrameReference[] = [{ type: "body", body: "ground", frame: "top" }, { type: "body", body: "cart", frame: "tread" }];
    const played = playStated({
      end: 2,
      bodies: [{ id: "ground", rig: GROUND_RIG, fixed: true }, { id: "cart", rig, place, attitude, values: { hub } }],
      statements: [{
        type: "relation", id: "rolls", location: { file: "wheels.ts", line: 2, column: 1 }, meet: "surfaces",
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, a: first ? tread! : ground!, b: first ? ground! : tread!,
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      }],
    });
    const { staging, schedule, motion, numberOf } = played;
    return {
      ...played,
      ask: (at: readonly number[], more: Partial<AutoMovieKinematicsSurfaceRolling.IProps> = {}) =>
        AutoMovieKinematicsSurfaceRolling.follow({
          staging, seconds: schedule.seconds, pieces: viewPieces(staging, motion), statement: numberOf("rolls"), at: Float64Array.from(at), side: "left", turns: true, ...more,
        }),
    };
  };
  const placesOf = ({ ask }: ReturnType<typeof drive>, at: readonly number[], more: Partial<AutoMovieKinematicsSurfaceRolling.IProps> = {}): readonly AutoMovieKinematicsSurfaceRolling.IPlace[] =>
    acceptStaged(ask(at, more))!.places.map((one) => {
      assert.ok(one);
      return one;
    });

  test("a wheel that is led turns by its way over its radius, with whole turns", (): void => {
    // A radius of 0.3 metres goes 1.885 metres in one turn, and one of 0.25 metres turns by 458.4 degrees over 2 metres.
    for (const [radius, way, turned] of [[0.3, 0.6 * Math.PI, 360], [0.25, 2, 458.3662361046586], [0.01, 2, 11459.155902616465], [3, 2, 38.19718634205488]] as const)
      for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) {
        const driven = drive({ rig: drawWheel({ kind, radius }), place: [[0, way / 2], radius, 0], first });
        const { body, places, spin } = acceptStaged(driven.ask([2, 0.5, 1]))!;
        assert.deepEqual([body, spin], [1, { coordinate: 0, sign: 1 }]);
        [1, 0.25, 0.5].forEach((share, index) => {
          const { rolled: { at, slip, statement }, turn, turnRate } = places[index]!;
          assert.equal(statement, driven.numberOf("rolls"));
          // It goes along +X, so the turn about +Z is negative. An error of a micrometre for each metre is allowed.
          near(turn, -turned * share, (1e-6 * way * DEGREE) / radius, `${kind} ${radius}`);
          near(turnRate, -turned / 2, (1e-6 * way * DEGREE) / radius);
          assert.ok(apart(at.position, { x: way * share, y: radius, z: 0 }) < 1e-9);
          assert.ok(twisted(at.rotation, multiply(about({ x: 0, y: 0, z: 1 }, -(way * share) / radius), LAID)) < 1e-6 / radius);
          assert.ok(Math.hypot(...slip) < 1e-9);
        });
      }
  });

  test("a turn follows a way that speeds up, stops and goes back", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.25 }), place: [[0, 1.5, -0.75, -0.1], 0.25, 0] });
    const at: readonly number[] = Array.from({ length: 21 }, (_, index) => index / 10);
    placesOf(driven, at).forEach(({ turn, turnRate }, index) => {
      const second: number = at[index]!;
      near(turn, (-(1.5 * second - 0.75 * second ** 2 - 0.1 * second ** 3) / 0.25) * DEGREE, 1e-6);
      near(turnRate, (-(1.5 - 1.5 * second - 0.3 * second ** 2) / 0.25) * DEGREE, 1e-6);
    });
  });

  test("a wheel on a curved way turns by the way along its heading and slips across it", (): void => {
    const radius: number = 0.2;
    const [across, along]: readonly (readonly number[])[] = [[0, 0.9, 0.2, -0.05], [0, -0.1, -0.3, 0.08]];
    const speed = ([, first, second, third]: readonly number[], at: number): number => first! + 2 * second! * at + 3 * third! * at * at;
    // The attitude (0, t / 4, 0, 1) heads by 2 atan(t / 4) about +Y.
    const headed = (at: number): number => 2 * Math.atan(at / 4);
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius }), place: [across!, radius, along!], attitude: [0, [0, 0.25], 0, 1] });
    const [place] = placesOf(driven, [2]);
    const sums: number[] = [0, 0, 0];
    const steps: number = 2000;
    for (let index: number = 0; index <= steps; ++index) {
      const at: number = (2 * index) / steps;
      const weight: number = ((index === 0 || index === steps ? 1 : index % 2 === 1 ? 4 : 2) * 2) / steps / 3;
      const [x, z, heading] = [speed(across!, at), speed(along!, at), headed(at)];
      const [forward, sideways] = [x * Math.cos(heading) - z * Math.sin(heading), x * Math.sin(heading) + z * Math.cos(heading)];
      sums[0]! += weight * forward;
      sums[1]! += weight * sideways * Math.sin(heading);
      sums[2]! += weight * sideways * Math.cos(heading);
    }
    // A quarter of the tolerance of a distance is what it may lose over the whole way.
    near(place!.turn, (-sums[0]! / radius) * DEGREE, (0.00025 / radius) * DEGREE);
    near(place!.rolled.slip[0], sums[1]!, 0.00025);
    near(place!.rolled.slip[1], sums[2]!, 0.00025);
    assert.ok(Math.hypot(...place!.rolled.slip) > 0.1);
  });

  test("a ball turns about the axis along the ground square to its way, and keeps the turns of each part", (): void => {
    const radius: number = 0.2;
    const rig: IAutoMovieRig = drawWheel({ kind: "sphere", radius, rolls: false });
    const straight = drive({ rig, place: [[0, 0.3], radius, [0, 0.4]] });
    const { places, spin } = acceptStaged(straight.ask([1, 2]))!;
    assert.equal(spin, null);
    places.forEach((one, index) => {
      assert.ok(one);
      assert.deepEqual([one.turn, one.turnRate], [0, 0]);
      assert.ok(twisted(one.rolled.at.rotation, multiply(about({ x: 0.8, y: 0, z: -0.6 }, (0.5 * (index + 1)) / radius), LAID)) < 0.00025 / radius);
      assert.ok(Math.hypot(...one.rolled.slip) < 1e-9);
    });

    // A quarter turn along +X and then one along +Z are not those of the straight way between both ends.
    const quarter: number = (radius * Math.PI) / 2;
    const corner: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(0, quarter, 0, 0, radius, 0, 0, 0, 0, 0, 0, 0, quarter, 0, 0, 0, radius, 0, 0, 0, 0, quarter, 0, 0),
    };
    const [turned] = placesOf(drive({ rig, place: corner }), [2]);
    const wanted: IAutoMovieQuaternion = [about({ x: 1, y: 0, z: 0 }, Math.PI / 2), about({ x: 0, y: 0, z: 1 }, -Math.PI / 2), LAID].reduce((one, other) => multiply(one, other));
    assert.ok(twisted(turned!.rolled.at.rotation, wanted) < 0.00025 / radius);
  });

  test("a cube goes on by its edge with every quarter turn", (): void => {
    const half: number = 0.25;
    // It tips over its lowest edge while its middle is led along a level line.
    const driven = drive({ rig: drawWheel({ kind: "box", radius: half, rolls: false }), place: [[0, 4 * half], half, 0] });
    placesOf(driven, [0.25, 0.5, 1, 2]).forEach(({ rolled: { at, slip } }, index) => {
      const turn: number = [45, 90, 180, 360][index]! / DEGREE;
      assert.ok(twisted(at.rotation, multiply(about({ x: 0, y: 0, z: 1 }, -turn), LAID)) < 0.001 / half, `${index}`);
      assert.ok(Math.hypot(...slip) < 1e-6);
    });
  });

  test("a site beside the middle of its ball rolls as the ball does", (): void => {
    const [radius, offset] = [0.2, { x: 0.05, y: -0.1, z: 0.08 }];
    const [plain, moved] = [undefined, offset].map((one) =>
      placesOf(drive({ rig: drawWheel({ kind: "sphere", radius, rolls: false, ...(one ? { offset: one } : {}) }), place: [[0, 0.5], radius, [0, 0, 0.1]] }), [0.6, 2]));
    plain!.forEach(({ rolled: { at } }, index) => {
      const { position, rotation } = moved![index]!.rolled.at;
      assert.ok(twisted(rotation, at.rotation) < 1e-9);
      // Both sites are turned alike in the ball, so the offset is seen in the axes of the ball.
      const arm: IAutoMovieVector3 = rotateVector(multiply(rotation, AutoMovieGeometryQuaternion.inverse(LAID)), offset);
      assert.ok(apart(AutoMovieGeometryVector3.subtract(position, arm), at.position) < 1e-9);
    });
  });

  test("a wheel whose turn is given slips by what its axle does not follow, as the judge of the motion reads it", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) {
      const driven = drive({ rig: drawWheel({ kind, radius: 0.3 }), place: [[0, 1.2], 0.3, [0, 0, 0.1]], hub: [0, (-0.6 / 0.3) * DEGREE], first });
      const { staging, schedule, motion, numberOf } = driven;
      for (const second of [0.7, 2]) {
        const [given] = placesOf(driven, [second], { turns: false });
        assert.deepEqual([given!.turn, given!.turnRate], [0, 0]);
        (["x", "z"] as const).forEach((measure, axis) => {
          const [span] = acceptStaged(AutoMovieKinematicsMotionMeasuring.measure({
            staging, schedule, motion, statement: numberOf("rolls"), measure, interval: { start: second, end: second }, side: "left", question: null, resolution: 1e-4,
          })).spans;
          assert.ok(span?.type === "known");
          near(given!.rolled.slip[axis]!, span.last, 0.00035, `${kind} ${first} ${measure}`);
        });
        // The one that may turn makes up for what its hub lacks, and keeps what lies across.
        const [mended] = placesOf(driven, [second]);
        near(mended!.turn, (-0.6 * second * DEGREE) / 0.3, 1e-6);
        near(Math.hypot(...mended!.rolled.slip), 0.1 * second ** 2, 1e-6);
      }
    }
  });

  test("a second is answered alike whichever others are asked, and one outside is the nearest within", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.2 }), place: [[0, 0.9, 0.2], 0.2, [0, 0, -0.3]], attitude: [0, [0, 0.25], 0, 1] });
    const alone = placesOf(driven, [1.3]);
    assert.deepEqual(placesOf(driven, [2, 0.1, 1.3]).slice(2), alone);
    const beyond = driven.ask([-1, 3]);
    assert.deepEqual(refuseStaged(beyond).map(({ kind }) => kind), ["range"]);
    assert.deepEqual(beyond.value?.places, placesOf(driven, [0, 2]));
    near(beyond.value!.places[0]!.turn, 0, 0);
  });

  test("a movement that is not known leaves its places empty", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.2 }), place: [[0, 1], 0.2, 0] });
    const answer = driven.ask([0, 1], { pieces: [] });
    assert.ok(refuseStaged(answer).every(({ kind }) => kind === "missing"));
    assert.deepEqual([answer.value?.places, answer.value?.body], [[null, null], 1]);
  });

  test("two flat surfaces and two round ones have no way to follow", (): void => {
    const { sites = [], ...slab } = GROUND_RIG;
    for (const [surface, kind] of [["top", "conflict"], ["tread", "uncalculated"]] as const) {
      const played = playStated({
        end: 2,
        bodies: [
          { id: "ground", rig: surface === "top" ? { ...slab, sites } : drawWheel({ kind: "sphere", radius: 1 }), fixed: true },
          { id: "cart", rig: surface === "top" ? { ...slab, id: "cart", sites } : drawWheel({ kind: "cylinder", radius: 0.2 }), place: [0, 1.2, 0] },
        ],
        statements: [{
          type: "relation", id: "rolls", location: { file: "wheels.ts", line: 2, column: 1 }, meet: "surfaces",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          a: { type: "body", body: "ground", frame: surface }, b: { type: "body", body: "cart", frame: surface },
        }],
      });
      const answer = AutoMovieKinematicsSurfaceRolling.follow({
        staging: played.staging, seconds: played.schedule.seconds, pieces: viewPieces(played.staging, played.motion),
        statement: played.numberOf("rolls"), at: Float64Array.of(1), side: "left", turns: true,
      });
      assert.deepEqual([refuseStaged(answer).map((one) => one.kind), answer.value], [[kind], null]);
    }
  });
});
