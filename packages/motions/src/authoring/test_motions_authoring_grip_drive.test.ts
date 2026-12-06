import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieMotionHumanGrip.drive` moves a mechanism with a hand,
 * `duration` times it from the defaults and `width` sizes a grasp.
 *
 * Scenarios, on an m-average performer, over the phases approach 0.6 s,
 * hold 0.5 s, release 0.4 s:
 *
 * 1. A knob turned 90 degrees at a world frame ahead of the chest, on from
 *    `contact`, turned by `release` and back by `end`: one track on the
 *    right arm from the action's start to `end`, the events `drive` and
 *    `driven` at their action seconds, and no prop drive, since the frame
 *    is no prop's articulation.
 * 2. Instants out of order refuse with `parameter` on `until`.
 * 3. A swing with no hinge on a frame that rides no hinge refuses with
 *    `affordance` on `mechanism.hinge`; a press with no travel on a frame
 *    with no articulation refuses with `parameter` on `mechanism.travel`.
 * 4. `duration` of each mechanism is its kind's defaults key.
 * 5. `width` of a carton's handle is the grasp's own aperture at the
 *    action's start (`at`), and a world frame refuses with `parameter` on
 *    `target`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the drive's part, its events, the timing, the width and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the parts and reads the values through the public owner on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations Event seconds are the named phases' instants, each duration uses its own defaults key, and the width equals the aperture read by `prepareAt`.
 */
export async function test_motions_authoring_grip_drive(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton] },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const knob = {
    type: "world",
    transform: {
      position: { x: -0.15, y: 1.1, z: 0.45 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  } as const;
  const effector = { type: "hand", side: "right", surface: "grip" } as const;

  // 1. The part.
  const turned: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.drive(context, {
      phases,
      target: knob,
      effector,
      mechanism: { type: "turn", angle: 90 },
      time: "contact",
      holdEnd: "release",
      end: "end",
    });
  const track = turned.tracks[0];
  TestValidator.predicate(
    "one track on the right arm over the whole trajectory",
    turned.tracks.length === 1 && track?.type === "limb" &&
      track.limb === "rightArm" && nclose(track.start, 0) && nclose(track.end, phases.time("end")),
  );
  TestValidator.equals(
    "drive event names",
    turned.events.map((e: IAutoMovieMotionEvent): string => e.name),
    ["drive", "driven"],
  );
  TestValidator.predicate("drive and driven at their action seconds",
    nclose(turned.events[0]!.time, phases.time("contact")) &&
    nclose(turned.events[1]!.time, phases.time("release")),
  );
  TestValidator.equals(
    "a frame that is no articulation drives no prop",
    turned.drives,
    [],
  );

  // 2. Order.
  TestValidator.equals(
    "a move that ends before the hand arrives refuses on until",
    refusal(() =>
      AutoMovieMotionHumanGrip.drive(context, {
        phases,
        target: knob,
        effector,
        mechanism: { type: "turn", angle: 90 },
        time: "release",
        holdEnd: "contact",
      }),
    ),
    ["parameter", "until"],
  );

  // 3. Mechanisms the target cannot answer.
  TestValidator.equals(
    "a swing with no hinge refuses on mechanism.hinge",
    refusal(() =>
      AutoMovieMotionHumanGrip.drive(context, {
        phases,
        target: knob,
        effector,
        mechanism: { type: "swing", angle: 60 },
        time: "contact",
      }),
    ),
    ["affordance", "mechanism.hinge"],
  );
  TestValidator.equals(
    "a press with no travel refuses on mechanism.travel",
    refusal(() =>
      AutoMovieMotionHumanGrip.drive(context, {
        phases,
        target: knob,
        effector: { type: "hand", side: "right", surface: "indexTip" },
        mechanism: { type: "press" },
        time: "contact",
      }),
    ),
    ["parameter", "mechanism.travel"],
  );

  // 4. Durations.
  for (const mechanism of [
    { type: "press", travel: 0.01 },
    { type: "turn", angle: 90 },
    { type: "slide", travel: 0.2 },
    { type: "swing", angle: 60 },
  ] as const)
    TestValidator.equals(
      `${mechanism.type} lasts its defaults key`,
      AutoMovieMotionHumanGrip.duration(context, { mechanism }),
      AutoMovieMotionHumanDefaults.number(context, { key: `drive.${mechanism.type}` })
        .value,
    );

  // 5. Widths.
  const handle = { type: "site", entity: "carton", site: "right" } as const;
  TestValidator.predicate(
    "a handle's width is the grasp's aperture",
    nclose(
      AutoMovieMotionHumanGrip.width(context, { target: handle, side: "right" }),
      AutoMovieMotionHumanGrip.prepareAt(context, { target: handle, side: "right" })(0).aperture,
    ),
  );
  TestValidator.equals(
    "a world frame has no width",
    refusal(() =>
      AutoMovieMotionHumanGrip.width(context, { target: knob, side: "right" }),
    ),
    ["parameter", "target"],
  );
}

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}
