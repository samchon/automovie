import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { AutoMovieMotionHumanHand } from "@automovie/motions";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { typingWitness } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/typingWitness";

/**
 * Check each single-handed typing base on the smaller stored body.
 *
 * Scenarios:
 *
 * 1. The right index presses the uppercase spelling of the left home key.
 * 2. The left index presses the right home key.
 * 3. Each base keeps both foot plants and the idle fingertips in place.
 *
 */
export async function test_motions_authoring_hand_type_base(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
  const keyboard: IAutoMovieMotionHumanProp = typingWitness.keyboardAt(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [keyboard] },
  );
  for (const [side, letter, x] of [
    ["right", "F", 1.5],
    ["left", "j", -1.5],
  ] as const) {
    const timing: IAutoMovieMotionHumanHand.ITypeMeasure =
      AutoMovieMotionHumanHand.measureType(context, { text: letter });
    typingWitness.verifyTyping(
      context,
      {
        phases: typingWitness.typingPhases(context, timing.duration, 0),
        start: "typing",
        keyboard: keyboard.subject,
        text: letter,
        hands: side,
        placement: "base",
      },
      timing,
      keyboard.frame.position,
      [{ side, x, z: 0 }],
    );
  }
}
