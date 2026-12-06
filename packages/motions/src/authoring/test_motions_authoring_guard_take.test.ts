import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanGuard,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The fighting stance forms from a square stance facing +Z with a left lead.
 *
 * Scenarios:
 *
 * 1. At the set event (0.6 s), the lead ankle stands 1.2 shoulder widths
 *    ahead of the rear. The ankles stand two hip half-widths apart across it.
 * 2. The body turns to −30 degrees so the lead shoulder is forward.
 * 3. The rear foot steps first and plants halfway through formation. The
 *    lead foot then steps, and both feet plant until the end.
 * 4. During the hold, the root dips 0.25 s after set and returns after 0.5 s,
 *    while the ankles stay on their plants.
 * 5. Setting the stance before it starts forming refuses on the axis `to`.
 * 6. The same props give the same postures.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the stance's length, its width, the turn, the bounce and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the stance on the entry base and reads its displayed ankles, posture, event and contact windows.
 * @evidence contracts/development/testing.md#independent-expectations Placement follows the body's measures and the stance's ratios. Event and plant times come from the authored clock and the ordering of the steps. The turn and bounce period follow the stance specification.
 */
export async function test_motions_authoring_guard_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "form", length: 0.6, fixed: true, event: false },
      { name: "set", length: 1, fixed: true },
    ],
  });
  function compose() {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGuard.take(context, {
          phases,
          start: "start",
          end: "set",
          lead: "left",
        }),
      ],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return {
      motion,
      posture: (seconds: number): IAutoMovieMotionHumanPosture =>
        read(seconds, [], undefined, context.entry.posture),
    };
  }

  const { motion, posture } = compose();
  const set = 0.6;
  const half = 0.3;
  const end = 1.6;
  const setEvent = motion.events.find(({ name }) => name === "set");
  TestValidator.predicate(
    "the stance sets at the authored second",
    motion.events.length === 1 && setEvent !== undefined && nclose(setEvent.time, set, 1e-9),
  );
  const planted = (part: "leftFoot" | "rightFoot", start: number, finish: number): boolean =>
    motion.contacts.some((contact) =>
      contact.part === part &&
      contact.kind === "plant" &&
      contact.support.kind === "ground" &&
      nclose(contact.start * motion.end, start, 1e-9) &&
      nclose(contact.end * motion.end, finish, 1e-9),
    );
  TestValidator.predicate(
    "the rear steps first, then both feet stay planted after set",
    motion.contacts.length === 3 &&
      planted("leftFoot", 0, half) &&
      planted("rightFoot", half, end) &&
      planted("leftFoot", set, end),
  );

  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  function ankles(shown: IAutoMovieMotionHumanPosture): readonly [IAutoMovieVector3, IAutoMovieVector3] {
    const bones = feet.map(display(shown));
    return [
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
    ];
  }

  const stood = posture(set);
  const [left, right] = ankles(stood);
  const apart = AutoMovieEngineVector3.subtract(left, right);
  // Closed-form placements in binary64: 1e-9 m.
  TestValidator.predicate(
    "the lead ankle stands the stance's length ahead and two hip half-widths across",
    nclose(apart.z, 2 * 1.2 * body.measure.shoulderHalfWidth, 1e-9) &&
      nclose(apart.x, 2 * body.measure.hipHalfWidth, 1e-9),
  );
  TestValidator.predicate(
    "the body turns 30 degrees from the line, the lead shoulder forward",
    nclose(stood.yaw, -30, 1e-9),
  );
  const dipped = posture(set + 0.25);
  const returned = posture(set + 0.5);
  TestValidator.predicate(
    "the held root dips at half a bounce and is back after a whole one",
    dipped.root.y < stood.root.y - 1e-6 &&
      nclose(returned.root.y, stood.root.y, 1e-9),
  );
  TestValidator.predicate(
    "the planted ankles stay in place while the root bounces",
    [dipped, returned].every((shown): boolean => {
      const [a, b] = ankles(shown);
      return vclose(a, left, AutoMovieEngineFilmTolerance.SLIP) &&
        vclose(b, right, AutoMovieEngineFilmTolerance.SLIP);
    }),
  );
  TestValidator.predicate(
    "a stance set before it forms is refused",
    (() => {
      try {
        AutoMovieMotionHumanGuard.take(context, { phases, start: "set", end: "start" });
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "to"
        );
      }
    })(),
  );

  const again = compose().posture;
  TestValidator.predicate(
    "the same props give the same postures",
    [0, set / 2, set, set + 0.25, end].every(
      (seconds: number): boolean =>
        JSON.stringify(posture(seconds)) === JSON.stringify(again(seconds)),
    ),
  );
}
