import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResolvedBones,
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
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The guard holds both wrists at places read on the entered body.
 *
 * Scenarios:
 *
 * 1. Moving the entry 1 m sideways and turning it 90 degrees moves and
 *    turns both wrists and elbows by the same rigid motion.
 * 2. Changing the lead reflects the wrists across the body's midline.
 * 3. The boxing guard places both wrists differently from the open guard.
 * 4. Holding only the left arm claims that arm and preserves the right arm's
 *    entry position. The guard emits no event or cue.
 * 5. A reversed window and an empty list of arms refuse on their own axes.
 * 6. The same props give the same posture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the rigid ride, the mirror, the styles, the held arms and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the guard's part on the entry base and reads the displayed wrists and elbows.
 * @evidence contracts/development/testing.md#independent-expectations The wrists and elbows transform with the entry or reflect with the lead. An unheld arm keeps its entry joints.
 */
export async function test_motions_authoring_guard_hold(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const wrists = ["leftHand", "rightHand"] as const;
  const elbows = ["leftLowerArm", "rightLowerArm"] as const;
  const bones = body.poseResolution.prepareBones([...wrists, ...elbows]);
  const position = (
    shown: IAutoMovieResolvedBones,
    bone: (typeof wrists)[number] | (typeof elbows)[number],
  ): IAutoMovieVector3 => shown[AutoMovieEngineBoneIndex[bone]]!.worldPosition;

  function clock(
    context: IAutoMovieMotionHumanActionContext<object>,
  ): IAutoMovieMotionHumanPhases<"hold" | "start" | "end"> {
    return AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "hold", length: 0.5, fixed: true, event: false }],
    });
  }

  function hold(
    context: IAutoMovieMotionHumanActionContext<object>,
    props: Pick<IAutoMovieMotionHumanGuard.IHold, "lead" | "style" | "sides"> = {},
  ) {
    const phases = clock(context);
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGuard.hold(context, {
          phases,
          start: "start",
          end: "end",
          lead: "left",
          ...props,
        }),
      ],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const posture = read(0.25, [], undefined, context.entry.posture);
    return { motion, posture, shown: bones.map(display(posture)) };
  }

  const here = motionActionContext(body, {});
  const first = hold(here);

  // A rigid motion: 90 degrees about +Y, then 1 m along +X.
  const there = motionActionContext(
    body,
    {},
    { at: { x: 1, y: 0, z: 0 }, yaw: 90 },
  );
  const moved = hold(there);
  const rigid = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: 1 + p.z,
    y: p.y,
    z: -p.x,
  });
  // Forward kinematics of the turned body in binary64: 1e-9 m.
  TestValidator.predicate(
    "the guard rides the body's rigid motion",
    [...wrists, ...elbows].every((bone): boolean =>
      vclose(
        position(moved.shown, bone),
        rigid(position(first.shown, bone)),
        1e-9,
      ),
    ),
  );

  const mirrored = hold(here, { lead: "right" });
  const reflect = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: -p.x,
    y: p.y,
    z: p.z,
  });
  // The fixture body is left-right symmetric to its recorded precision.
  TestValidator.predicate(
    "leading with the other hand mirrors the guard",
    vclose(position(mirrored.shown, "rightHand"), reflect(position(first.shown, "leftHand")), 1e-6) &&
      vclose(position(mirrored.shown, "leftHand"), reflect(position(first.shown, "rightHand")), 1e-6),
  );

  const boxing = hold(here, { style: "boxing" });
  TestValidator.predicate(
    "each style is its own place",
    wrists.every((bone): boolean =>
      !vclose(position(boxing.shown, bone), position(first.shown, bone), 1e-6),
    ),
  );

  const phases = clock(here);
  const single = hold(here, { sides: ["left"] });
  const entry = bones.map(here.entry.pose);
  TestValidator.equals(
    "holding one arm claims only that arm",
    single.motion.tracks.flatMap((track) =>
      track.type === "limb" ? [track.limb] : [],
    ),
    ["leftArm"],
  );
  TestValidator.predicate(
    "the other arm keeps its entry posture",
    vclose(position(single.shown, "leftHand"), position(first.shown, "leftHand"), 1e-9) &&
      vclose(position(single.shown, "rightHand"), position(entry, "rightHand"), 1e-9) &&
      vclose(position(single.shown, "rightLowerArm"), position(entry, "rightLowerArm"), 1e-9),
  );
  TestValidator.equals(
    "holding emits no event or cue",
    [single.motion.events, single.motion.cues],
    [[], []],
  );

  const refused = (task: () => unknown, axis: string): boolean => {
    try {
      task();
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis
      );
    }
  };
  TestValidator.predicate(
    "refusals name their axes",
    refused(
      () => AutoMovieMotionHumanGuard.hold(here, { phases, start: "end", end: "start" }),
      "to",
    ) &&
      refused(
        () => AutoMovieMotionHumanGuard.hold(here, { phases, start: "start", end: "end", sides: [] }),
        "sides",
      ),
  );

  TestValidator.equals(
    "the same props give the same posture",
    hold(here).posture,
    first.posture,
  );
}
