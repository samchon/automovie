import type {
  IAutoMovieRig,
  IAutoMovieStagedLoose,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { readLaws } from "../outside-influence/readLaws";
import { groundMovement } from "../root-carrying/groundMovement";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import { trackLoose } from "./trackLoose";

const { distance } = TRIAL_SETTING.tolerance;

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

/** The box comes twice to the end of the cord, which the cart takes along. */
function drive(): IAutoMovieStaging {
  const stage: IAutoMovieStaging = createDrive([
    ...["half", "end"].map((moment) => {
      const goal = goalOnPlace(moment, atMoment(moment), onBody("box"), { x: 0, y: 0, z: 0 });
      assert.ok(goal.aim.type === "frame");
      return { ...goal, id: `at-${moment}`, aim: { ...goal.aim, in: onBody("cart", "tip") } };
    }),
    {
      type: "influence", id: "pull", when: spanOf(atMoment("begin"), atMoment("end")),
      law: { type: "force", at: onBody("box"), in: onBody("cart", "tip"), force: { x: 1, y: 0, z: 0 } },
    },
  ]);
  return { ...stage, bodies: stage.bodies.map((body) => (body.id === "cart" ? placeBody("cart", CART, {}, true) : body)) };
}

/** A run up to a second in which each point goes away by 0.1 m/s2, which the stored cubics follow exactly. */
function runTo(end: number): ILooseRun {
  const steps: readonly number[] = Array.from({ length: end + 1 }, (_, step) => step);
  const block: IAutoMovieStagedLoose = {
    part: 0, interval: { start: 0, end }, step: 1, points: 3, link: -1, error: 0, depth: null,
    places: Float32Array.from(steps.flatMap((second) => HEIGHTS.flatMap((y) => [0.05 * second * second, y, 0]))),
    speeds: Float32Array.from(steps.flatMap((second) => HEIGHTS.flatMap(() => [0.1 * second, 0, 0]))),
  };
  return { interval: block.interval, pieces: [], loose: [{ body: 0, parts: [block] }], loads: [], events: [], end: [], fits: "", parted: [], kept: [] };
}

function withMovement(work: (timed: ITimed, movement: IMovement) => void): void {
  withTimed(drive(), (timed) => {
    const laid: IAutoMovieStagingResult<{ readonly movement: IMovement }> = groundMovement(timed);
    assert.ok(laid.success);
    // The cord hangs free from the first second to the last one.
    const request: ILooseRequest = {
      leaders: Int32Array.of(0), readers: new Int32Array(0), from: 0, to: 1, members: [{ part: { body: 0, link: null, loose: 0 }, from: 0, to: 1 }],
    };
    work({ ...timed, requests: [request] }, laid.value.movement);
  });
}

describe("The curves of a frame on a loose part of the played movement", (): void => {
  test("a bad neighbouring part is reported while the actual tip still moves", () => {
    withMovement((timed, movement) => {
      const told: string[] = [];
      const whole = runTo(4);
      const block = whole.loose[0]!.parts[0]!;
      const run = { ...whole, loose: [{ body: 0, parts: [block, { ...block, part: 7 }] }] };
      const tracks = trackLoose(
        { ...timed, passes: { ...timed.passes, tell: ({ reason }) => told.push(reason) } },
        { ...movement, runs: [{ members: "", run }] },
        null,
      );
      assert.equal(told.filter((reason) => reason.includes("number 7")).length, 1);
      assert.equal(tracks.length, 1);
      const { place, attitude } = tracks[0]!;
      near(readFrameCurves(place, attitude, 2, "right").at.position.x, 0.2, distance / 8, "tip");
    });
  });

  test("two statements that name one frame get one track, as far as the simulation has come", (): void => {
    withMovement((timed, movement) => {
      assert.deepEqual(trackLoose(timed, movement, null), []);
      for (const end of [3, 4]) {
        const tracks = trackLoose(timed, { ...movement, runs: [{ members: "", run: runTo(end) }] }, null);
        assert.deepEqual(tracks.map(({ interval }) => interval), [{ start: 0, end }]);
        for (const second of [0.5, 1.7, 3]) {
          const { at: { position: { x, y } }, velocity: { linear } } = readFrameCurves(tracks[0]!.place, tracks[0]!.attitude, second, "left");
          near(x, 0.05 * second * second, distance / 8, `the way at ${second} s`);
          near(y, HEIGHTS[2]!, distance / 8, `the height at ${second} s`);
          near(linear.x, 0.1 * second, 0.01, `the speed at ${second} s`);
        }
      }
    });
  });

  test("an influence is read where the part lies as long as no simulation has come to it, and that is told", (): void => {
    withMovement((timed, movement) => {
      const told: string[] = [];
      const [law] = readLaws({
        timed, pieces: movement.pieces, runs: [], bodies: [2], owns: () => true, interval: { start: 0, end: 4 }, tell: ({ kind }) => told.push(kind),
      });
      assert.ok(law?.type === "force" && law.in.type === "moves");
      assert.deepEqual([told, law.during], [["uncalculated"], { start: 0, end: 4 }]);
      for (const second of [0.5, 2, 3.5]) {
        const { at: { position: { x, y } } } = readFrameCurves(law.in.move.place, law.in.move.attitude, second, "left");
        near(x, 0, distance, `the way at ${second} s`);
        near(y, HEIGHTS[2]!, distance, `the height at ${second} s`);
      }
    });
  });

  test("a part that nothing runs is known all the time, and the curves of the last look stand while nothing moved", (): void => {
    withMovement((asked, movement) => {
      const timed: ITimed = { ...asked, requests: [] };
      const followed = trackLoose(timed, movement, null);
      assert.deepEqual(followed.map(({ interval }) => interval), [{ start: 0, end: 4 }]);
      const last = { pieces: movement.pieces, runs: movement.runs, followed };
      assert.equal(trackLoose(timed, movement, last), followed);
      assert.notEqual(trackLoose(timed, { ...movement, runs: [...movement.runs] }, last), followed);
    });
  });
});
