import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import type { ITimed } from "./ITimed";
import { freeLoose } from "./freeLoose";
import { simulateLoose } from "./simulateLoose";
import { standCurve } from "./standCurve";

const G: number = -TRIAL_SETTING.gravity.y;
const LIFE = { start: 0, end: 1 };
const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [] });
const HANGER: IAutoMovieRig = {
  ...BLOCK,
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
    rest: Float64Array.of(0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
  }],
};

/** Work on one body, which stands as a leader or is let go at the begin. */
function run<Value>(body: IAutoMovieStagingBody, work: (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[], request: ILooseRequest) => Value): Value {
  const staging = { ...TRIAL_SETTING, id: "runs", end: atMoment("end"), bodies: [body], statements: [momentAt("begin", 0), momentAt("end", 1)] };
  return withTimed(staging, (timed) => {
    const isFree: boolean = body.fixed !== true;
    const { x, y, z } = body.start!.place.position;
    const { from, to } = timed.staging.bodies[0]!;
    const pieces: readonly IAutoMovieResolvedPieces[] = isFree ? [] : [{
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [x, y, z], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0),
    }];
    return work(timed, pieces, {
      members: [{ part: { body: 0, link: null, loose: isFree ? null : 0 }, from, to }], leaders: Int32Array.from(isFree ? [] : [0]), readers: new Int32Array(0), from, to,
    });
  });
}
function valueOf(answer: IAutoMovieStagingResult<ILooseRun, ILooseRun>): ILooseRun {
  assert.ok(answer.success, answer.success ? "" : JSON.stringify(answer.errors.map(({ kind, reason }) => ({ kind, reason }))));
  return answer.value;
}
function heightAt({ pieces }: ILooseRun, second: number): number {
  const out: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(pieces[0]!.place!, second, "left", out);
  return out[1]!;
}

describe("Loose things over a time", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;

  test("a cord that hangs stays where it hangs", (): void => {
    const cord = run(placeBody("post", HANGER, {}, true), (timed, pieces, request) => valueOf(simulateLoose(timed, { pieces }, request, 1, null)));
    assert.deepEqual([cord.interval, cord.pieces.length, cord.loose.length, cord.events.length], [LIFE, 0, 1, 0]);
    for (const { places, points } of cord.loose[0]!.parts)
      for (let at: number = 0; at < places.length; at += 3 * points)
        [0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0].forEach((expected, number) => near(places[at + number]!, expected, distance, `number ${number}`));
  });

  test("a body that is let go falls, and a run in two parts gives what one gives", (): void => {
    const body = placeBody("stone", BLOCK, { place: { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } });
    run(body, (timed, pieces, request) => {
      const whole = valueOf(simulateLoose(timed, { pieces }, request, 1, null));
      const first = valueOf(simulateLoose(timed, { pieces }, request, 0.5, null));
      const second = valueOf(simulateLoose(timed, { pieces }, request, 1, first));
      assert.deepEqual([first.interval, second.interval], [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }]);
      for (const [one, seconds] of [[whole, 0.5], [first, 0.5], [whole, 1], [second, 1]] as const)
        near(heightAt(one, seconds), 5 - (G * seconds * seconds) / 2, distance, `the height at ${seconds} s`);
    });
  });

  test("in a staging that asks for no time beyond its begin nothing is run on", (): void => {
    run(placeBody("post", HANGER, {}, true), (timed, pieces, request) => {
      const none = valueOf(simulateLoose(timed, { pieces }, request, 0, null));
      assert.deepEqual([none.interval, none.loose, none.pieces], [{ start: 0, end: 0 }, [], []]);
    });
  });

  test("a body leaves with its place, its speeds and its share of the mass", (): void => {
    const velocity = { linear: { x: 3, y: 0, z: 0 }, angular: { x: 0, y: 90, z: 0 } };
    run(placeBody("stone", BLOCK, { velocity }), (timed, pieces) => {
      const freed = freeLoose(timed, { pieces }, 0, 0);
      assert.ok(freed.success);
      const { state: { places, speeds }, taken } = freed.value;
      assert.deepEqual([Array.from(places), Array.from(speeds)], [[0, 0, 0, 0, 0, 0, 1], [3, 0, 0, 0, 90, 0]]);
      near(taken.mass, 2, 1e-9, "kilograms");
      near(taken.momentum.x, 6, 1e-9, "momentum");
      // An even cube with sides of 0.1 m, a quarter turn in a second.
      near(taken.angular.y, ((2 * 0.01) / 6) * (Math.PI / 2), 1e-9, "angular momentum");
      const nowhere = freeLoose({ ...timed, staging: { ...timed.staging, bodies: timed.staging.bodies.map((one) => ({ ...one, start: null })) } }, { pieces }, 0, 0);
      assert.deepEqual([nowhere.success, nowhere.value], [false, null]);
    });
  });
});
