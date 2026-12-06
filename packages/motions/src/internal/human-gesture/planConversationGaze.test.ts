import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IConversationGazeProps } from "./IConversationGazeProps";
import { planConversationGaze } from "./planConversationGaze";

/** Participant a speaks for 4 s, then listens to b for 4 s. */
function props(seed: string): IConversationGazeProps {
  return {
    subject: "a",
    partner: "b",
    turns: [
      { speaker: "a", start: 0, end: 4 },
      { speaker: "b", start: 4, end: 8 },
    ],
    random: motionActionContext.random(seed, "a", "gaze", 1)("glances"),
    eyes: 1.6,
  };
}

describe("planConversationGaze", () => {
  test("looks at the one partner's face in every turn, alternating with looks away", () => {
    const layers: IAutoMovieMotionHumanGaze.ILayer[] = planConversationGaze(props("unit"));
    const faces = layers.filter(({ target }) => target.kind === "person");
    assert.ok(faces.length >= 2);
    for (const { target } of faces) assert.deepEqual(target, { kind: "person", subject: "b", region: "face" });
    // Each turn opens on the partner's face.
    for (const turn of [0, 4])
      assert.equal(layers.find(({ start }) => start === turn)?.target.kind, "person");
  });

  test("starts layers in strictly increasing order inside the turns and never releases the last", () => {
    const layers: IAutoMovieMotionHumanGaze.ILayer[] = planConversationGaze(props("unit"));
    for (let i = 1; i < layers.length; i++) assert.ok(layers[i - 1]!.start < layers[i]!.start);
    assert.ok(layers.every(({ start, end }) => start >= 0 && start < 8 && end === undefined));
  });

  test("replays from the same seed", () => {
    assert.deepEqual(planConversationGaze(props("unit")), planConversationGaze(props("unit")));
  });

  test("refuses a turn that starts before the film", () => {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      planConversationGaze({ ...props("unit"), turns: [{ speaker: "a", start: -1, end: 4 }] }),
    );
    assert.equal(refusal?.axis, "turns.start");
  });
});
