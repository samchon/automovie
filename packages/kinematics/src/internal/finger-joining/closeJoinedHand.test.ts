import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { joiningRig, JOINING_FIGURE } from "../test/finger-joining/joiningFigure";
import { closeJoinedHand } from "./closeJoinedHand";
import { fingerHook } from "./fingerHook";
import type { IJoiningHand } from "./IJoiningHand";
import type { IJoiningObstacle } from "./IJoiningObstacle";
import { prepareJoiningHand } from "./prepareJoiningHand";

const nothing: IJoiningObstacle = { distance: () => Infinity };

function measured(): IJoiningHand {
  const hand = prepareJoiningHand(joiningRig("left"), "left");
  assert.ok(hand.success);
  return hand.value;
}

test("hooked little fingers bend round the one that hangs in them while the rest folds", () => {
  const hand = measured();
  const { closed, cores } = closeJoinedHand(hand, { hooks: new Map([["Little", JOINING_FIGURE.finger]]) }, nothing, undefined, true);
  assert.equal(closed.length, 15);
  const [base, middle, end] = ["leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal"]
    .map((bone) => closed.find((joint) => joint.bone === bone)!);
  assert.equal(base!.flexion, 0);
  assert.ok(middle!.flexion! > 0 && end!.flexion! > 0);
  // The other fingers fold at the knuckle, which the hook keeps straight.
  assert.ok(closed.find((joint) => joint.bone === "leftIndexProximal")!.flexion! > 45);
  // The finger that hangs in the hook keeps its room, but for what flesh gives.
  const { hung } = fingerHook(hand.digits.get("Little")!, JOINING_FIGURE.finger);
  for (const { ends, radius } of cores.slice(9, 12))
    assert.ok(Math3.segmentSegmentDistance(...ends, ...hung.ends) - radius - hung.radius >= -Film.FILM_SITE - 1e-12);
});

test("the thumb stays out where all four fingers are hooked", () => {
  const radii = (["Index", "Middle", "Ring", "Little"] as const).map((name) => [name, JOINING_FIGURE.finger] as const);
  const { closed, open } = closeJoinedHand(measured(), { hooks: new Map(radii) }, nothing, undefined, true);
  assert.equal(closed.length, 12);
  assert.ok(!closed.some(({ bone }) => bone.includes("Thumb")));
  assert.ok(open.every(({ flexion }) => flexion === 0));
});

test("spread fingers close until they touch the hand beneath them, in bounded steps", () => {
  let reads: number = 0;
  // The other hand as everything 2 cm or more below the palm.
  const slab: IJoiningObstacle = { distance: (a, b) => { ++reads; return Math.min(a.y, b.y) + 0.02; } };
  const { closed, gap } = closeJoinedHand(measured(), { aside: new Map([["Index", 10], ["Little", -10]]) }, slab, undefined, false);
  assert.equal(closed.length, 12);
  assert.ok(gap >= -Film.FILM_SITE - 1e-12 && gap <= 0);
  for (const [bone, abduction] of [["leftIndexProximal", 10], ["leftMiddleProximal", 0], ["leftLittleProximal", -10]] as const)
    assert.ok(Math.abs(closed.find((joint) => joint.bone === bone)!.abduction! - abduction) < 1e-9);
  // Each finger's tip runs at most its length times the bend of its joints. A step is
  // a millimetre or more, and three more steps end at a contact.
  const [first, second, third] = JOINING_FIGURE.segments;
  const way: number = (110 * (first + second + third) + 110 * (second + third) + 80 * third) * Math.PI / 180;
  assert.ok(reads <= 4 * 3 * (Math.ceil(way / Film.FILM_REFINEMENT) + 5 + 1));
});
