import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { typingWitness } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/typingWitness";

/**
 * Check the default typing overlay's clock and displayed keystrokes.
 *
 * Scenarios:
 *
 * 1. Both hands type letters and a space after a nonzero start with a pause.
 * 2. The fingertips hold the entry before typing. Both feet stay planted.
 * 3. Digit capsules clear at 30 Hz and at each press. Resampling reproduces tips.
 * 4. Invalid text, pauses, windows and keyboard placement refuse on their axes.
 *
 */
export async function test_motions_authoring_hand_type(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const keyboard: IAutoMovieMotionHumanProp = typingWitness.keyboardAt(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { offset: 2, props: [keyboard] },
  );
  const text: string = "fj ";
  const pauseAfter: IAutoMovieMotionHumanHand.IMeasureType["pauseAfter"] = {
    key: 1,
    duration: 0.25,
  };
  const straight: IAutoMovieMotionHumanHand.ITypeMeasure =
    AutoMovieMotionHumanHand.measureType(context, { text });
  const paused: IAutoMovieMotionHumanHand.ITypeMeasure =
    AutoMovieMotionHumanHand.measureType(context, { text, pauseAfter });
  const replay: IAutoMovieMotionHumanHand.ITypeMeasure =
    AutoMovieMotionHumanHand.measureType(context, { text, pauseAfter });
  TestValidator.predicate(
    "the same occurrence replays its keystroke timing",
    replay.times.length === paused.times.length &&
      replay.times.every((time, i) => nclose(time, paused.times[i]!)) &&
      nclose(replay.duration, paused.duration),
  );
  TestValidator.predicate(
    "the fixed lead and the pause shift only later keystrokes and the end",
    nclose(paused.times[0]!, 0.3) &&
      nclose(paused.times[1]! - straight.times[1]!, 0.25) &&
      nclose(paused.times[2]! - straight.times[2]!, 0.25) &&
      nclose(paused.duration - straight.duration, 0.25),
  );
  const phases: IAutoMovieMotionHumanPhases<typingWitness.Instant> = typingWitness.typingPhases(
    context,
    paused.duration,
    0.2,
  );
  const props: IAutoMovieMotionHumanHand.IType<typingWitness.Instant> = {
    phases,
    start: "typing",
    keyboard: keyboard.subject,
    text,
    pauseAfter,
  };
  const frameReads: number[] = [];
  typingWitness.verifyTyping(
    {
      ...context,
      prop(subject: string): IAutoMovieMotionHumanPropReader {
        const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
        return {
          ...read,
          frame(time: number): IAutoMovieRigidTransform {
            frameReads.push(time);
            return read.frame(time);
          },
        };
      },
    },
    props,
    paused,
    keyboard.frame.position,
    [
      { side: "left", x: 1.5, z: 0 },
      { side: "right", x: -1.5, z: 0 },
      { side: "right", x: -1.5, z: -2 },
    ],
  );
  TestValidator.predicate(
    "the frame is read once, when typing starts",
    frameReads.length === 1 &&
      nclose(frameReads[0]!, context.offset + phases.time("typing")),
  );

  expectRefusal("empty text", ["parameter", "text"], () =>
    AutoMovieMotionHumanHand.type(context, { ...props, text: "" }),
  );
  expectRefusal("unknown key", ["parameter", "text"], () =>
    AutoMovieMotionHumanHand.type(context, { ...props, text: "#" }),
  );
  expectRefusal(
    "pause after the last key",
    ["parameter", "pauseAfter.key"],
    () =>
      AutoMovieMotionHumanHand.measureType(context, {
        text,
        pauseAfter: { key: 3, duration: 1 },
      }),
  );
  expectRefusal("negative pause", ["parameter", "pauseAfter.seconds"], () =>
    AutoMovieMotionHumanHand.measureType(context, {
      text,
      pauseAfter: { key: 1, duration: -1 },
    }),
  );
  expectRefusal("short phase", ["parameter", "typing.end"], () =>
    AutoMovieMotionHumanHand.type(context, {
      ...props,
      phases: typingWitness.typingPhases(context, paused.duration - 0.01, 0.2),
    }),
  );
  const missing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [{ ...keyboard, affordances: [] }] },
  );
  expectRefusal("missing home row", ["affordance", "keyboard"], () =>
    AutoMovieMotionHumanHand.type(missing, props),
  );
  const high: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [
        {
          ...keyboard,
          frame: {
            ...keyboard.frame,
            position: {
              ...keyboard.frame.position,
              y: keyboard.frame.position.y + 1,
            },
          },
        },
      ],
    },
  );
  expectRefusal("keyboard above reach", ["reach", "keyboard"], () =>
    AutoMovieMotionHumanHand.type(high, props),
  );
}

/** Check the public error category and the input that caused the refusal. */
function expectRefusal(
  label: string,
  expected: readonly [string, string],
  call: () => unknown,
): void {
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    call,
  );
  const actual: readonly [string | undefined, string | undefined] = [
    refusal?.kind,
    refusal?.axis,
  ];
  TestValidator.equals(label, actual, expected);
}
