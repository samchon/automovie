import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

/** Second of the key, and the degrees that the hinge goes until then. */
const [KEY, WAY] = [0.5, 60] as const;

/** Rates in degrees per second and accelerations in degrees per squared second may be off by a cubic that is read to twelve digits. */
const ROUNDING: number = 1e-6;

/** The rate at the key and the greatest acceleration on the way to it, where the pace passes its key at a share of its movement. */
function pass(passes: number, speed: number | null): { readonly value: number; readonly rate: number; readonly acceleration: number } {
  const open = { type: "open" } as const;
  const rig: IAutoMovieRig = createReachRig("arm", ["y"], 1, 0);
  return withTimed({
    ...TRIAL_SETTING, id: "throws", end: atMoment("end"), bodies: [placeBody("arm", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("release", KEY), momentAt("end", 1.5),
      {
        type: "keys", id: "delivers", body: "arm", pace: { type: "eased", passes },
        keys: [
          { at: atMoment("begin"), values: [{ of: "h0", value: 0 }] },
          { at: atMoment("release"), values: [{ of: "h0", value: WAY }] },
        ],
      },
      ...(speed === null ? [] : [{
        type: "goal" as const, id: "leaves", when: { type: "moment" as const, at: atMoment("release") },
        aim: {
          type: "frame" as const, in: TRIAL_WORLD, frame: onBody("arm", "tip"),
          hold: { x: open, y: open, z: open, turnX: open, turnY: open, turnZ: open },
          // The tip lies at `(sin, 0, cos)` of the turn, so its speed points along `(cos, 0, -sin)`.
          velocity: { linear: { x: speed / 2, y: 0, z: -speed * Math.sqrt(0.75) } }, speedTolerance: 0.001,
        },
      }]),
    ],
  }, (timed) => {
    let movement: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    for (const step of timed.steps.keys())
      ({ movement } = leadTargets(timed, acceptStaged(firstWay(timed, movement, step)), step));
    const at = (second: number) => acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, bodies: [0], pieces: movement.pieces, second, side: "left",
    })).bodies[0]!;
    const steps: number = 64;
    const rates: readonly number[] = Array.from({ length: steps + 1 }, (_, index) => at(Math.max(1e-9, (KEY * index) / steps)).rates![0]!);
    return {
      value: at(KEY).values[0]!, rate: rates[steps]!,
      acceleration: Math.max(...rates.slice(1).map((rate, index) => (Math.abs(rate - rates[index]!) * steps) / KEY)),
    };
  });
}

test("a pace passes its key with the speed that something else states for the end there", (): void => {
  const free = pass(0.6, null);
  for (const share of [2 / 3, 1.2]) {
    const rate: number = share * free.rate;
    const asked = pass(0.6, (rate * Math.PI) / 180);
    const facts: string = JSON.stringify({ share, free, asked });
    near(asked.value, WAY, TRIAL_SETTING.tolerance.angle, `the key ${facts}`);
    near(asked.rate, rate, 0.1, `the rate at the key ${facts}`);
    // One movement does it. A correction in the last piece would ask for many times the acceleration of the pace.
    assert.ok(asked.acceleration <= 2 * free.acceleration, facts);
  }
});

test("a pace whose key nothing else asks for passes it at its own share", (): void => {
  // An eased movement that rests at its key has the rate 0 there.
  assert.ok(Math.abs(pass(1, null).rate) <= ROUNDING);
  assert.ok(pass(0.6, null).rate > WAY / KEY);
});
