import type { IAutoMovieResolvedPieces, IAutoMovieStagingGoal } from "@automovie/interface";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { IPosedTarget } from "./IPosedTarget";
import { productAtEnd } from "./productAtEnd";

const LIFE = { start: 0, end: 1 };
/** Metres in a second, below three times each of the ways, with which an eased way of that time still can end. */
const RATE: number = 0.15;

// A bar of one metre turns by 30 degrees in a second. Its tip then has gone 0.5 m along X and `2 sin 15°` metres in all.
test.each<readonly [string, IAutoMovieStagingGoal["aim"], number]>([
  ["the rate of a distance along an axis counts the way along that axis", {
    type: "measure", within: { least: RATE, most: RATE },
    measure: { type: "rate", of: { type: "distance", from: TRIAL_WORLD, to: onBody("arm", "tip"), along: { x: 1, y: 0, z: 0 } } },
  }, RATE / 0.5],
  ["the rate of a distance counts its change and not the way beside it", {
    type: "measure", within: { least: RATE, most: RATE },
    measure: { type: "rate", of: { type: "distance", from: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: -1 }), to: onBody("arm", "tip") } },
    // From a point one metre behind the hinge the tip is 2 m away first and then 2 cos 15°.
  }, RATE / (2 - Math.sqrt(2 + Math.sqrt(3)))],
  ["a rate that is only bounded gives no speed", {
    type: "measure", within: { most: RATE },
    measure: { type: "rate", of: { type: "distance", from: TRIAL_WORLD, to: onBody("arm", "tip"), along: { x: 1, y: 0, z: 0 } } },
  }, 0],
  ["the speed of a place counts the whole way", {
    type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"), hold: {}, velocity: { linear: { x: RATE, y: 0, z: 0 } },
  }, RATE / Math.sqrt(2 - Math.sqrt(3))],
])("%s", (_name, aim, product): void => {
  withTimed({
    ...TRIAL_SETTING, id: "arrives", end: atMoment("end"), bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1), { type: "goal", id: "swings", when: { type: "moment", at: atMoment("end") }, aim }],
  }, (timed): void => {
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: [lineCurve("scalar", 0, 1, [0], [30])], still: Float64Array.of(0),
    }];
    const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(30), velocity: null, rates: null }] };
    const own = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const target: IPosedTarget = {
      second: 1, statements: [2], open: own, roots: [], laid: own, near: pose, starts: () => "rest", knot: { second: 1, pose, asked: [], parts: [] },
    };
    near(acceptStaged(productAtEnd(timed, pieces, target, 0)), product, 1e-9, "the product");
  });
});
