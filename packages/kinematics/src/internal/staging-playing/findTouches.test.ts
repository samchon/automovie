import type { IAutoMovieRig, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { playInLegs } from "../test/playInLegs";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

const HALF: number = 0.1;
const SPEED: number = 2;
/** The hand sets off a metre before the block, so its face reaches that of the block after 0.8 m. */
const HIT: number = (1 - 2 * HALF) / SPEED;

/**
 * Play a hand of 2 kg that comes along X at 2 m/s and a block of 2 kg that stands in its way, both
 * without weight. No statement says that or when they meet. A third body goes its way far from both.
 */
function blow(law: IAutoMovieStagingMeetingLaw): Pick<ReturnType<typeof playInLegs>, "motion" | "legs"> & { readonly at: (second: number) => readonly [hand: number, block: number] } {
  const rigOf = (id: string) => createBlockRig({ id, half: { x: HALF, y: HALF, z: HALF }, mass: 2, sites: [] });
  const { motion, legs } = playInLegs({
    ...TRIAL_SETTING, id: "crossing", gravity: { x: 0, y: 0, z: 0 }, end: { ...atMoment("begin"), offset: 1 },
    bodies: [
      placeBody("hand", rigOf("hand"), { place: { ...TRIAL_ORIGIN, position: { x: -1, y: 0, z: 0 } }, velocity: { linear: { x: SPEED, y: 0, z: 0 } } }),
      placeBody("block", rigOf("block")),
      placeBody("aside", rigOf("aside"), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 5 } } }, true),
    ],
    statements: [
      momentAt("begin", 0),
      goalOnPlace("strolls", { ...atMoment("begin"), offset: 1 }, onBody("aside"), { x: 1, y: 0, z: 5 }),
      { type: "meeting", id: "meets", during: spanOf(atMoment("begin")), a: { bodies: ["hand"] }, b: { bodies: ["block"] }, law },
    ],
  });
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(reader.success);
  return {
    motion,
    legs,
    at: (second) => reader.value.read({ second }).bodies.map((body) => {
      assert.ok(body.type === "present", `A body is absent at ${second} s.`);
      return body.frames[0]!;
    }) as [number, number],
  };
}

describe("Bodies that meet without a statement of when", (): void => {
  test("two that stick go on together with their common momentum", (): void => {
    const { motion, at } = blow({ type: "stick" });
    assert.deepEqual(motion.relations.map(({ statement: { path } }) => path), [["meets", "touch-0"]]);
    const [relation] = motion.relations;
    near(relation!.interval.start, HIT, 2 * TRIAL_SETTING.tolerance.time, "the second of the touch");
    for (const second of [0.5, 0.75, 1]) {
      const [hand, block] = at(second);
      near(block - hand, 2 * HALF, TRIAL_SETTING.tolerance.distance, `the distance at ${second} s`);
      near(block, (SPEED / 2) * (second - HIT), 2 * TRIAL_SETTING.tolerance.distance, `the way of the block at ${second} s`);
    }
  });

  test("two solid ones exchange their speeds when nothing is lost", (): void => {
    const { motion, at } = blow({ type: "solid", rebound: 1, friction: 0 });
    assert.equal(motion.relations.length, 0);
    const [hit, ...others] = motion.events.filter(({ kind }) => kind === "impact");
    assert.equal(others.length, 0);
    near(hit!.second, HIT, 2 * TRIAL_SETTING.tolerance.time, "the second of the impact");
    const push = AutoMovieGeometryVector3.length(hit!.impulse!);
    near(push, 2 * SPEED, 0.01 * push, "the push");
    const [hand, block] = at(1);
    near(hand, -2 * HALF, 2 * TRIAL_SETTING.tolerance.distance, "the hand stands");
    near(block, SPEED * (1 - HIT), 2 * TRIAL_SETTING.tolerance.distance, "the block goes on");
  });

  test("a touch on the way ends the leg, and only its two bodies begin anew there", (): void => {
    const { legs, motion } = blow({ type: "stick" });
    assert.deepEqual(legs, [
      { second: -Infinity, bodies: ["hand", "block", "aside"] },
      { second: motion.relations[0]!.interval.start, bodies: ["hand", "block"] },
    ]);
  });

  test("two that pass each other end no leg, and neither do two solid ones that are run together", (): void => {
    for (const law of [{ type: "pass" }, { type: "solid", rebound: 1, friction: 0 }] as const)
      assert.equal(blow(law).legs.length, 1, law.type);
  });

  test("two that may pass each other do not touch", (): void => {
    const { motion, at } = blow({ type: "pass" });
    assert.equal(motion.events.filter(({ kind }) => kind === "impact").length, 0);
    near(at(1)[0], SPEED - 1, TRIAL_SETTING.tolerance.distance, "the hand goes on");
  });

  test("a driven one stops at a solid one and leaves it again", (): void => {
    // The keys lead the head at 1 m/s to the panel, which its face meets at 1 s, and by 2 s back
    // to that place. Between both they would lead it 0.25 m into the panel, past the middle of it.
    const head: IAutoMovieRig = createBlockRig({ id: "head", half: { x: HALF, y: HALF, z: HALF }, mass: 2, sites: [] });
    const base: IAutoMovieRig = createBlockRig({ id: "carriage", half: { x: HALF, y: HALF, z: HALF }, mass: 2, sites: [] });
    const slider: IAutoMovieRig = {
      ...head, links: [...base.links, ...head.links],
      joints: [{
        id: "rail", parent: base.links[0]!.id, child: head.links[0]!.id,
        frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } },
        motion: { type: "axes", axes: [{ id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -2, most: 2 }, rest: 0 }] },
      }],
    };
    const panel: IAutoMovieRig = createBlockRig({ id: "panel", half: { x: 5 * HALF, y: HALF, z: 5 * HALF }, mass: null, sites: [] });
    const { motion, legs } = playInLegs({
      ...TRIAL_SETTING, id: "stopped", gravity: { x: 0, y: 0, z: 0 }, end: { ...atMoment("begin"), offset: 3 },
      bodies: [
        placeBody("ram", slider, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: -2 - 2 * HALF, z: 0 } } }, true),
        placeBody("panel", panel, {}, true),
      ],
      statements: [
        momentAt("begin", 0), momentAt("inside", 1), momentAt("back", 2), momentAt("done", 3),
        {
          type: "base", id: "drives", body: "ram", during: spanOf(atMoment("begin"), atMoment("done")), pace: { type: "keyed" },
          keys: [["begin", -1, 1], ["inside", 0, 1], ["back", 0, -1], ["done", -1, -1]].map(([at, value, rate]) => ({
            at: atMoment(at as string), values: [{ of: "rail", axis: "travel", value: value as number, rate: rate as number }],
          })),
        },
        {
          type: "meeting", id: "stops", during: spanOf(atMoment("begin")), a: { bodies: ["ram"], only: [{ body: "ram", part: head.links[0]!.id }] }, b: { bodies: ["panel"] },
          law: { type: "solid", rebound: 0, friction: 0 },
        },
      ],
    });
    // It goes on from the touch, and the panel takes nothing up.
    assert.deepEqual(legs.map(({ bodies }) => bodies), [["ram", "panel"], ["ram"]]);
    near(legs[1]!.second, 1, 2 * TRIAL_SETTING.tolerance.time, "the begin of the second leg");
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(reader.success);
    const course = Array.from({ length: 25 }, (_, step) => step / 8).map((second) => {
      const [ram] = reader.value.read({ second }).bodies;
      assert.ok(ram!.type === "present");
      return { second, travel: ram!.frames[8]! + 2 * HALF };
    });
    const told: string = JSON.stringify({ course: course.map(({ second, travel }) => [second, Number(travel.toFixed(4))]), events: motion.events });
    for (const { second, travel } of course)
      near(travel, second < 1 ? second - 1 : second > 2 ? 2 - second : 0, TRIAL_SETTING.tolerance.distance, `the travel at ${second} s of ${told}`);
  });
});
