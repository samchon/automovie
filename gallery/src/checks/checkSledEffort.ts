import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Read the distinct planted press and moving drag in the published takes. */
export const checkSledEffort: readonly checkSceneTakes.IReader[] = [
  { scene: "stuck-sled", takes: [0, 2], read: press },
  { scene: "trailing-sled", takes: [0, 2], read: drag },
  { scene: "sled-and-carry", takes: [0, 2], read: workout },
  { scene: "heavy-push", takes: [0, 2], read: heavyHaul },
];

function press({ performance }: checkSceneTakes.IPlayed): void {
  const acts = readPerformance.actions(performance, "ath", false).filter(({ program }) => program === "pushPull");
  assert.equal(acts.length, 3);
  const sled = readPerformance.prop(performance, "sled");
  const standing = readPerformance.bones(performance, "ath");
  const start = sled(0);
  for (const [index, id] of ["push-light", "push-firm", "pull-light"].entries()) {
    const contact = readPerformance.instant(performance, id, "press");
    const release = readPerformance.instant(performance, id, "release");
    assert(release > contact, `${id} bears before releasing`);
    const middle = (contact + release) / 2;
    const action = acts[index]!;
    handPair(performance, action, middle, "bear");
    for (const time of [contact, middle, release]) {
      assert.deepEqual(sled(time), start, `${id} leaves the sled at rest`);
      for (const part of ["leftFoot", "rightFoot"] as const) {
        const bone = AutoMovieGeometryBoneIndex[part];
        const drift = AutoMovieGeometryVector3.distance(
          standing(time)[bone]!.worldPosition,
          standing(contact)[bone]!.worldPosition,
        );
        assert(drift <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${part} slips during ${id}`);
      }
    }
  }
}

function drag({ performance }: checkSceneTakes.IPlayed): void {
  const roll = readPerformance.instant(performance, "drag", "roll");
  const release = readPerformance.instant(performance, "drag", "release");
  assert(release > roll, "the loaded sled travels before release");
  const sled = readPerformance.prop(performance, "sled");
  const left = readPerformance.site(performance, "sled", "right");
  const right = readPerformance.site(performance, "sled", "left");
  const hips = readPerformance.bones(performance, "ath");
  const action = readPerformance.actions(performance, "ath", false).find(({ program }) => program === "pushPull");
  assert(action);
  const middle = (roll + release) / 2;
  handPair(performance, action, middle, "grip");
  for (const time of [roll, middle, release]) {
    const hip = hips(time)[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
    assert(requireSceneResult(left(time)).position.z < hip.z && requireSceneResult(right(time)).position.z < hip.z, "both handles trail the hips");
  }
  assert(sled(release).position.z - sled(roll).position.z > 1, "the sled follows the athlete down the lane");
  assert.deepEqual(sled(performance.interval.end), sled(release), "the floor load rests at release");
}

function handPair(
  performance: IAutoMoviePerformanceReader,
  action: IAutoMoviePerformanceReader.IAction,
  at: number,
  expected: "bear" | "grip",
  prop: string = "sled",
): void {
  const hands = performance.contacts.filter(({ performer, action: id, start, end, kind, support }) =>
    performer === action.performer &&
    id === action.action &&
    start <= at && at < end &&
    kind === expected &&
    support.kind === "prop" &&
    support.subject === prop,
  );
  assert.deepEqual(
    hands.map(({ part }) => part).sort((a, b) => a.localeCompare(b)),
    ["leftHand", "rightHand"],
  );
}

/** The cargo stays mounted and the worker grips the resistant door throughout the swing. */
function heavyHaul({ performance }: checkSceneTakes.IPlayed): void {
  const time = (of: string, event: string): number => readPerformance.instant(performance, of, event);
  const cart = readPerformance.prop(performance, "cart");
  const cargo = readPerformance.prop(performance, "cart-crate");
  const basket = readPerformance.site(performance, "cart", "load");
  for (const [actor, anchor] of [["ivy", "cart-first"], ["mel", "cart-second"]] as const) {
    const roll = time(anchor, "roll");
    const stop = time(anchor, "stop");
    const action = readPerformance.actions(performance, actor, false).find(({ program }) => program === "pushCart");
    assert(action);
    const middle = (roll + stop) / 2;
    handPair(performance, action, middle, "grip", "cart");
    assert(cart(stop).position.z - cart(roll).position.z >= 0.75);
    for (const second of [roll, middle, stop])
      assert(AutoMovieGeometryVector3.distance(cargo(second).position, requireSceneResult(basket(second)).position) <=
        AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  }
  const start = time("crate-drag", "roll");
  const end = time("crate-drag", "release");
  const crate = readPerformance.prop(performance, "skid-crate");
  const deck = readPerformance.site(performance, "skid", "deck");
  assert(crate(end).position.z - crate(start).position.z > 1);
  for (const second of [start, end])
    assert(AutoMovieGeometryVector3.distance(crate(second).position, requireSceneResult(deck(second)).position) <=
      AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  const swing = time("door-hinge", "strokeStart");
  const opened = time("door-hinge", "strokeEnd");
  // The scene's 45 kg door and 35 N pull budget take over a second for 20°.
  assert(opened - swing > 1, "the loaded hinge extends the opening stroke");
  const operation = readPerformance.actions(performance, "mel", false).find(({ program }) => program === "operate");
  assert(operation);
  const middle = (swing + opened) / 2;
  assert(performance.contacts.some(({ performer, action, start: cStart, end: cEnd, kind, support }) =>
    performer === "mel" &&
    action === operation.action &&
    cStart <= middle && middle < cEnd &&
    kind === "grip" &&
    support.kind === "prop" &&
    support.subject === "door"));
  const hinge = readPerformance.state(performance, "door");
  assert.deepEqual(
    hinge(opened),
    hinge(performance.interval.end),
    "the driven leaf remains open after release",
  );
  assert(
    Math.abs((hinge(opened)["hinge"] ?? 0) - 20) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
    "the native hinge reaches the authored opening",
  );
}

function workout({ performance }: checkSceneTakes.IPlayed): void {
  const roll = readPerformance.instant(performance, "heavy-sled", "roll");
  const release = readPerformance.instant(performance, "heavy-sled", "release");
  assert(release > roll, "both hands keep hold during the push");
  const action = readPerformance.actions(performance, "yul", false).find(({ program }) => program === "pushPull");
  assert(action);
  const middle = (roll + release) / 2;
  handPair(performance, action, middle, "grip");
  const sled = readPerformance.prop(performance, "sled");
  const load = readPerformance.prop(performance, "sled-load");
  const deck = readPerformance.site(performance, "sled", "deck");
  assert(sled(release).position.z - sled(roll).position.z > 1.5, "the loaded sled moves down the lane");
  for (const time of [roll, middle, release, performance.interval.end])
    assert(AutoMovieGeometryVector3.distance(load(time).position, requireSceneResult(deck(time)).position) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  assert.deepEqual(sled(performance.interval.end), sled(release), "the sled stays where it was released");
}
