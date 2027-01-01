import type {
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { supportsAt } from "../mass-leading/supportsAt";
import type { TrialSide } from "../test/trial/TrialSide";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { askBalance } from "../test/trial/askBalance";
import { atMoment } from "../test/trial/atMoment";
import { createPersonRig } from "../test/trial/createPersonRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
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

test.each(["left", "right"] as const)("a person who steps across behind keeps the weight on the feet, with the %s foot behind", (behind) => {
  const { timed, movement, violations } = playRounds(stage(behind));
  assert.ok(movement.masses.length > 0);
  for (const second of [0.2, 0.55, 0.6, 1.1, 1.4, 1.9, 2.3]) {
    const samples = supportsAt(timed, movement, second);
    assert.ok(samples.length > 0, `missing support at ${second}`);
    for (const { support } of samples)
      assert.ok(support.reserve >= -TRIAL_SETTING.tolerance.distance, `${second}: ${support.reserve}`);
  }
  const lost = violations.filter(({ of }) => of.type === "limit" && of.field === "support")
    .map(({ interval, worst, remains }) => ({
      interval, worst, posed: remains.value,
      planned: supportsAt(timed, movement, worst).map(({ record, support, centre }) => ({
        reserve: support.reserve, centre, phase: record.phase, interval: record.interval,
        side: worst === record.interval.end && record.interval.start < worst ? "left" : "right",
        bodies: [...record.bodies], contacts: record.load === null ? [] : [...record.bearing],
      })),
    }));
  assert.deepEqual(lost, []);
});
