import type {
  IAutoMovieFrameReference,
  IAutoMovieRig,
  IAutoMovieStagedLoose,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { ITimed } from "../leg-solving/ITimed";
import type { IWorld } from "../leg-solving/IWorld";
import type { ILooseRun } from "../loose-running/ILooseRun";
import { groundMovement } from "../root-carrying/groundMovement";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { IBaseRead } from "./IBaseRead";
import { listBaseReads } from "./listBaseReads";
import { trackFrame } from "./trackFrame";
import { trackFrames } from "./trackFrames";

const { distance } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** Heights of the points of a cord below its body. The last one carries the site. */
const HEIGHTS: readonly number[] = [-0.1, -0.6, -1.1];

const CART: IAutoMovieRig = {
  ...createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }),
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
    rest: Float64Array.from(HEIGHTS.flatMap((y) => [0, y, 0])), fixed: [{ link: "cartBody", points: Uint32Array.of(0) }],
  }],
  sites: [{ id: "tip", material: "surface", on: { type: "loose", id: "line", points: [{ index: 2, weight: 1 }] }, surface: { type: "point" } }],
};

/** The box comes to a frame at a moment, with a speed that is known to an error. */
function reach(id: string, moment: string, within: IAutoMovieFrameReference, speedTolerance?: number): IAutoMovieStagingGoal {
  const goal: IAutoMovieStagingGoal = goalOnPlace(id, atMoment(moment), onBody("box"), { x: 0, y: 0, z: 0 });
  assert.ok(goal.aim.type === "frame");
  return { ...goal, aim: { ...goal.aim, in: within, ...(speedTolerance === undefined ? {} : { velocity: { linear: { x: 0, y: 0, z: 0 } }, speedTolerance }) } };
}

/** The cart takes its cord along, and the box asks twice where the end of the cord would be. */
function drive(within: IAutoMovieFrameReference, tolerances: readonly [number?, number?] = []): IAutoMovieStaging {
  const stage: IAutoMovieStaging = createDrive([reach("first", "half", within, tolerances[0]), reach("last", "end", within, tolerances[1])]);
  return { ...stage, bodies: stage.bodies.map((body) => (body.id === "cart" ? placeBody("cart", CART, {}, true) : body)) };
}

const TIP: IAutoMovieFrameReference = { type: "base", frame: onBody("cart", "tip") };

function trackOf(timed: ITimed, change: (world: IWorld) => IWorld = (world) => world, read: Partial<IBaseRead> = {}): AutoMovieKinematicsFrameReading.ITrack {
  const [asked, ...others] = listBaseReads(timed);
  assert.ok(asked !== undefined && others.length === 0);
  const track = trackFrame(change(valueOf(groundMovement(timed))), { ...asked, ...read }, ({ reason }) => assert.fail(reason));
  assert.ok(track !== null);
  return track;
}

describe("A frame of another movement on a loose part", (): void => {
  test("a part that nothing has run there goes with its body in its rest shape", (): void => {
    withTimed(drive(TIP), (timed) => {
      const track = trackOf(timed);
      assert.deepEqual(track.interval, { start: 2, end: 4 });
      for (const second of [2, 4]) {
        const { x, y, z } = readFrameCurves(track.place, track.attitude, second, second === 4 ? "left" : "right").at.position;
        [x, y, z].forEach((value, axis) => near(value, [0, HEIGHTS[2]!, second][axis]!, distance / 8, `axis ${axis} at ${second} s`));
      }
    });
  });

  test("one that has run there is where its points were, with their speeds", (): void => {
    // Each point goes away by 0.1 m/s2, which the stored cubics follow exactly.
    const steps: readonly number[] = [0, 1, 2, 3, 4];
    const block: IAutoMovieStagedLoose = {
      part: 0, interval: { start: 0, end: 4 }, step: 1, points: 3, link: -1, error: 0, depth: null,
      places: Float32Array.from(steps.flatMap((second) => HEIGHTS.flatMap((y) => [0.05 * second * second, y, 0]))),
      speeds: Float32Array.from(steps.flatMap((second) => HEIGHTS.flatMap(() => [0.1 * second, 0, 0]))),
    };
    const run: ILooseRun = {
      interval: block.interval, pieces: [], loose: [{ body: 0, parts: [block] }], loads: [], events: [], end: [], fits: "", parted: [], kept: [],
    };
    withTimed(drive(TIP), (timed) => {
      const track = trackOf(
        timed,
        (world) => ({ ...world, movement: { ...world.movement, runs: [{ members: "", run }] } }),
        { interval: { start: 0, end: 4 }, speeds: { linear: 0.01 } },
      );
      assert.ok([...track.place.times].includes(3), "a step of the simulation is a knot");
      for (const second of [0.5, 1.7, 3]) {
        const { at: { position: { x, y } }, velocity: { linear } } = readFrameCurves(track.place, track.attitude, second, "right");
        near(x, 0.05 * second * second, distance / 8, `the way at ${second} s`);
        near(y, HEIGHTS[2]!, distance / 8, `the height at ${second} s`);
        near(linear.x, 0.1 * second, 0.01 / 8, `the speed at ${second} s`);
      }
    });
  });
});

describe("The errors of speeds at which a frame of another movement is read", (): void => {
  const speedsOf = (staging: IAutoMovieStaging): readonly IBaseRead.ISpeeds[] => withTimed(staging, (timed) => listBaseReads(timed).map(({ speeds }) => speeds));

  test("the least one counts, and without a stated speed there is none", (): void => {
    assert.deepEqual(speedsOf(drive(TIP, [0.3, 0.02])), [{ linear: 0.02 }]);
    assert.deepEqual(speedsOf(drive(TIP, [0.3])), [{ linear: 0.3 }]);
    assert.deepEqual(speedsOf(drive(TIP)), [{}]);
  });
});

test("a straight frame skips unrelated moments and keeps a velocity corner on both sides", (): void => {
  const base: IAutoMovieFrameReference = { type: "base", frame: onBody("cart") };
  const stage = createDrive([
    reach("first", "begin", base), reach("last", "end", base),
    momentAt("quarter", 1), momentAt("thirdQuarter", 3),
  ]);
  withTimed(stage, (timed) => {
    for (const corner of [false, true]) {
      let visits = 0;
      const straight = lineCurve("place", 0, 4, [0, 0, 0], [0, 0, 4]);
      const place = corner ? chainCurves([
        lineCurve("place", 0, 2, [0, 0, 0], [0, 0, 2]),
        lineCurve("place", 2, 4, [0, 0, 2], [0, 0, 0]),
      ]) : straight;
      const track = trackOf(timed, (world) => ({
        ...world,
        timed: { ...world.timed, passes: {
          ...world.timed.passes,
          placeFrames: (props) => {
            ++visits;
            return world.timed.passes.placeFrames(props);
          },
        } },
        movement: { ...world.movement, pieces: world.movement.pieces.map((piece) =>
          piece.body === 0 ? { ...piece, place } : piece) },
      }));
      // The bound of a line leaves only both ends and the middle of each piece to read.
      assert.equal(visits, corner ? 6 : 3);
      assert.deepEqual([...track.place.times], corner ? [0, 2, 4] : [0, 4]);
      for (const side of ["left", "right"] as const) {
        const { at, velocity } = readFrameCurves(track.place, track.attitude, 2, side);
        assert.equal(at.position.z, 2);
        assert.equal(velocity.linear.z, side === "right" && corner ? -1 : 1);
      }
    }
  });
});

test("a straight frame shared by many readers sweeps once per sample and reports its warnings once", (): void => {
  const base: IAutoMovieFrameReference = { type: "base", frame: onBody("cart") };
  withTimed(createDrive([reach("first", "begin", base), reach("last", "end", base)]), (timed) => {
    const { movement } = valueOf(groundMovement(timed));
    const frame = listBaseReads(timed)[0]!.frame.of[0]!;
    const place = lineCurve("place", 0, 4, [0, 0, 0], [0, 0, 4]);
    // The chord of a quarter turn. Its direction turns unevenly, so the bound needs the quarters too.
    const turn = lineCurve("attitude", 0, 4, [0, 0, 0, 1], [0, 0, Math.SQRT1_2, Math.SQRT1_2]);
    const warning = stagingFinding({
      kind: "undecided", severity: "warning", segments: ["frames", 0], value: null,
      expected: "A direction", reason: "The direction is assumed.", fix: "State a direction.",
    });
    for (const [count, turns] of [1, 32, 64].flatMap((count) => [[count, false], [count, true]] as const)) {
      const pieces = movement.pieces.map((piece) => piece.body !== 0 ? piece : {
        ...piece, place, ...(turns && { attitude: turn }),
      });
      let visits = 0;
      const told: (number | undefined)[] = [];
      const tracks = valueOf(trackFrames({
        timed: { ...timed, passes: {
          ...timed.passes,
          placeFrames: (props) => {
            ++visits;
            const placed = timed.passes.placeFrames(props);
            return { ...placed, warnings: [warning] };
          },
        } },
        pieces, frames: Array.from({ length: count }, () => frame), within: null,
        interval: { start: 0, end: 4 }, name: "cart",
        tell: (one, second) => { assert.deepEqual(one, warning); told.push(second); },
      }));
      // The line needs both ends and the middle. The turn adds the quarters first.
      if (turns) assert.deepEqual(told.slice(0, 5), [0, 4, 2, 1, 3]);
      else assert.deepEqual(told, [0, 4, 2]);
      assert.equal(visits, told.length);
      assert.equal(new Set(told).size, told.length);
      assert.equal(tracks.length, count);
      for (const { place, attitude } of tracks) {
        const { at, velocity } = readFrameCurves(place, attitude, 3, "right");
        assert.equal(at.position.z, 3);
        assert.equal(velocity.linear.z, 1);
      }
    }
  });
});
