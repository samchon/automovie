import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import {
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../test/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Keep swipe contact and the cut to the next action on different cues.
 *
 * Scenarios:
 * 1. The approached display keeps entry plants and one unloaded index contact.
 * 2. The cut opens after withdrawal, on the unscaled authored clock.
 * 3. A missing approach is refused by the public trace admission.
 */
export async function test_motions_everyday_swipe_touchscreen_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const yaw: number = Math.PI / 12;
  const pitch: number = -75 * Math.PI / 360;
  const tablet: IAutoMovieMotionHumanProp = {
    subject: "tablet",
    fixed: true,
    frame: {
      position: { x: -0.15, y: 0.75 * body.measure.stature, z: 0.35 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: [
      {
        id: "glass",
        kind: "surface",
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.multiply(
            { x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) },
            { x: Math.sin(pitch), y: 0, z: 0, w: Math.cos(pitch) },
          ),
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
        width: 0.18,
        depth: 0.12,
      },
    ],
  };
  const params: AutoMovieMotionHumanEveryday.ISwipeTouchscreen = {
    prop: tablet.subject,
    screen: "glass",
    from: 0.04 / 0.18,
    to: -0.04 / 0.18,
    approach: 0.2,
    duration: 0.4,
    withdraw: 0.3,
  };
  const context = motionActionContext(body, params, {
    props: [tablet],
    tempo: 1.5,
  });
  const plan = AutoMovieMotionHumanEveryday.swipeTouchscreen(context);
  assert.equal(plan.decisive, "touchOut");
  assert.deepEqual(
    plan.events.map(({ name }) => name),
    ["touchIn", "touchOut", "withdrawn"],
  );
  assert.ok(nclose(plan.events[0]!.time, 0.2));
  assert.ok(nclose(plan.events[1]!.time, 0.6));
  assert.ok(nclose(plan.events[2]!.time, 0.9) && nclose(plan.end, 0.9));
  assert.equal(plan.interrupts.any?.[0]?.window.start, "withdrawn");

  const hands = plan.contacts.filter(({ part }) => part === "rightHand");
  assert.equal(hands.length, 1);
  const [contact] = hands;
  assert.equal(contact?.kind, "bear");
  assert.equal(contact.region, "indexPadRight");
  assert.equal(contact.load, 0);
  assert.deepEqual(contact.support, { kind: "prop", subject: tablet.subject });
  assert.ok(nclose(contact.start * plan.end, 0.2));
  assert.ok(nclose(contact.end * plan.end, 0.6));
  assert.equal(plan.contacts.filter(({ kind, start, end }) =>
    kind === "plant" && start === 0 && end === 1).length, 2);

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanEveryday.swipeTouchscreen({
      ...context,
      params: { ...params, approach: 0 },
    }),
  );
  assert.equal(refusal?.kind, "parameter");
  assert.equal(refusal?.axis, "travel");
}
