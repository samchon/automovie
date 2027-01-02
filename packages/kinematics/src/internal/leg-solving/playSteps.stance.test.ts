import type {
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import type { TrialSide } from "../test/trial/TrialSide";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { askBalance } from "../test/trial/askBalance";
import { atMoment } from "../test/trial/atMoment";
import { createPersonRig } from "../test/trial/createPersonRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

const STATURE = 1.7;
const FOOT = 0.152 * STATURE;
const SINK = 0.1;
/** The hips of a stand with knees that are not quite straight. */
const STAND = 0.52 * STATURE;

/**
 * A stand on both feet, a step of one foot across behind the other one, a sink between
 * both, and the way back. Only the weight shift from rest within the first hold takes
 * the foot behind off the ground.
 */
const stage = (behind: TrialSide): IAutoMovieStaging => {
  const front: TrialSide = behind === "left" ? "right" : "left";
  const outward = (side: TrialSide): number => (side === "left" ? 1 : -1);
  const stand = (
    id: string,
    side: TrialSide,
    part: "Heel" | "Toes",
    during: IAutoMovieStagingInterval,
    place: { readonly x: number; readonly z: number } = { x: 0, z: 0 },
    rest: Partial<Pick<IAutoMovieStagingRelation, "hold" | "begin">> = {},
  ): IAutoMovieStagingRelation => meetAt(
    id, during,
    offsetFrom(onBody("ground", "floor"), {
      x: outward(side) * 0.0955 * STATURE + place.x, y: 0, z: place.z + (part === "Heel" ? -0.25 : 0.48) * FOOT,
    }),
    onBody("person", `${side}${part}`), rest,
  );
  const feet = (id: string, side: TrialSide, during: IAutoMovieStagingInterval, rest?: Parameters<typeof stand>[5]) =>
    (["Heel", "Toes"] as const).map((part) => stand(`${id}${part}`, side, part, during, undefined, rest));
  const hips = (at: string, sinks: number, from?: string): IAutoMovieStagingGoal => {
    const held = (value: number) => ({ type: "held", value }) as const;
    return {
      type: "goal", id: `hips-${at}`, when: { type: "moment", at: atMoment(at) },
      ...(from === undefined ? {} : { approach: { from: atMoment(from) } }),
      aim: {
        type: "frame", in: TRIAL_WORLD, frame: onBody("person"),
        hold: { x: held(0), y: held(STAND - sinks), z: held(0), turnX: held(0), turnY: held(0), turnZ: held(0) },
      },
    };
  };
  const approached = (from: string) => ({ over: 0, approach: { from: atMoment(from) } });
  const at = (id: string): IAutoMovieInstantReference => atMoment(id);
  return {
    ...TRIAL_SETTING, id: `behind-${behind}`, end: at("settled"),
    bodies: [
      placeGround(),
      placeBody("person", createPersonRig(STATURE, 60), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: STAND, z: 0 } } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("still", 0.2), momentAt("placed", 0.6), momentAt("low", 1.1), momentAt("left", 1.4),
      momentAt("risen", 1.9), momentAt("home", 2.3), momentAt("settled", 2.6),
      ...feet("front", front, spanOf(at("begin"))),
      ...feet("before", behind, spanOf(at("begin"), at("still"))),
      stand("behind", behind, "Toes", spanOf(at("placed"), at("risen")), { x: outward(front) * 0.16, z: -0.3 }, {
        begin: approached("still"),
        hold: { turnX: { type: "open" }, turnY: { type: "bounded", least: -15, most: 15 }, turnZ: { type: "bounded", least: -15, most: 15 } },
      }),
      ...feet("after", behind, spanOf(at("home")), { begin: approached("risen") }),
      askBalance("person"),
      hips("low", SINK, "placed"), hips("left", SINK), hips("risen", 0), hips("settled", 0),
    ],
  };
};

test.each(["left", "right"] as const)("a person who steps across behind meets all foot holds and hip goals geometrically, with the %s foot behind", (behind) => {
  const { timed, movement, violations } = playRounds(stage(behind));
  const { distance } = TRIAL_SETTING.tolerance;
  // Pure animator: no implicit mass/balance records or support-polygon violations.
  assert.equal(movement.masses.length, 0);
  const supportViolations = violations.filter(({ of }) => of.type === "limit" && of.field === "support");
  assert.deepEqual(supportViolations, []);

  const front: TrialSide = behind === "left" ? "right" : "left";
  const outward = (side: TrialSide): number => (side === "left" ? 1 : -1);
  const personBody = timed.staging.bodies.findIndex(({ id }) => id === "person");
  assert.ok(personBody >= 0);
  const siteFrame = (siteName: string) => {
    const rig = timed.staging.bodies[personBody]!.rig;
    const site = rig.sites.findIndex(({ id }) => id === siteName);
    assert.ok(site >= 0, `missing site ${siteName}`);
    const entry = rig.sites[site]!;
    const declared = rig.rig.sites![site]!.on;
    assert.equal(declared.type, "link");
    return {
      type: "fixed" as const,
      body: personBody,
      link: entry.link,
      site,
      transform: declared.frame,
    };
  };
  const readSite = (siteName: string, second: number) =>
    acceptStaged(frameMotion(timed, movement.pieces, [siteFrame(siteName)], second, second === 0 ? "right" : "left"))[0]!.at.position;

  // Verify authored hip goals at low, left, risen and settled moments.
  for (const [second, expectedY] of [
    [1.1, STAND - SINK],
    [1.4, STAND - SINK],
    [1.9, STAND],
    [2.6, STAND],
  ] as const) {
    const pose = acceptStaged(readPose({
      passes: timed.passes,
      staging: timed.staging,
      bodies: [personBody],
      pieces: movement.pieces,
      second,
      side: "left",
    })).bodies[0]!.root.position;
    near(pose.x, 0, distance, `hips x at ${second}`);
    near(pose.y, expectedY, distance, `hips y at ${second}`);
    near(pose.z, 0, distance, `hips z at ${second}`);
  }

  // Verify front foot holds throughout and behind foot holds at step-behind and return.
  for (const second of [0.2, 0.6, 1.1, 1.4, 1.9, 2.3, 2.6]) {
    for (const [part, zShare] of [["Heel", -0.25], ["Toes", 0.48]] as const) {
      const p = readSite(`${front}${part}`, second);
      near(p.x, outward(front) * 0.0955 * STATURE, distance, `front ${part} x at ${second}`);
      near(p.y, 0, distance, `front ${part} y at ${second}`);
      near(p.z, zShare * FOOT, distance, `front ${part} z at ${second}`);
    }
  }
  for (const second of [0.6, 1.1, 1.4, 1.9]) {
    const p = readSite(`${behind}Toes`, second);
    near(p.x, outward(behind) * 0.0955 * STATURE + outward(front) * 0.16, distance, `behind Toes x at ${second}`);
    near(p.y, 0, distance, `behind Toes y at ${second}`);
    near(p.z, -0.3 + 0.48 * FOOT, distance, `behind Toes z at ${second}`);
  }
  for (const second of [2.3, 2.6]) {
    for (const [part, zShare] of [["Heel", -0.25], ["Toes", 0.48]] as const) {
      const p = readSite(`${behind}${part}`, second);
      near(p.x, outward(behind) * 0.0955 * STATURE, distance, `home ${part} x at ${second}`);
      near(p.y, 0, distance, `home ${part} y at ${second}`);
      near(p.z, zShare * FOOT, distance, `home ${part} z at ${second}`);
    }
  }
});
