import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Measures gaze planning and scaled phase timing through the authoring SDK.
 *
 * Scenarios:
 *
 * 1. A look at a face for the first second of a two-second window counts half.
 * 2. Each turn starts on the partner's face and the same seed replays the gaze.
 * 3. The approach scales with relative hip height and supplies an entered base.
 */
export async function test_motions_authoring_sdk_published_mz(): Promise<void> {
  const face: IAutoMovieMotionTarget = {
    kind: "person",
    subject: "b",
    region: "face",
  };
  const layers: IAutoMovieMotionHumanGaze.ILayer[] = [
    { target: face, start: 0 },
    {
      target: { kind: "point", at: { x: 1, y: 1.6, z: 1 }, frame: "world" },
      start: 1,
    },
  ];
  TestValidator.predicate(
    "one of two seconds is on the partner",
    nclose(
      AutoMovieMotionHumanLook.share({ layers, start: 0, end: 2 }),
      0.5,
      0,
    ),
  );

  /** Plan both turns from the same stream. */
  function glances(): IAutoMovieMotionHumanGaze.ILayer[] {
    return AutoMovieMotionHumanLook.glances({
      subject: "a",
      turns: [
        { speaker: "a", start: 0, end: 4 },
        { speaker: "b", start: 4, end: 8 },
      ],
      partner: (): string => "b",
      random: AutoMovieEngineRandom.createRandom(
        AutoMovieEngineRandom.deriveSeed("glances"),
      ),
      eyes: 1.6,
    });
  }

  const first: IAutoMovieMotionHumanGaze.ILayer[] = glances();
  TestValidator.equals(
    "both turns open with one gaze at the partner's face",
    first
      .filter(
        ({ start }: IAutoMovieMotionHumanGaze.ILayer): boolean =>
          start === 0 || start === 4,
      )
      .map(
        ({
          start,
          target,
        }: IAutoMovieMotionHumanGaze.ILayer): IAutoMovieMotionHumanGaze.ILayer => ({
          start,
          target,
        }),
      ),
    [
      { start: 0, target: face },
      { start: 4, target: face },
    ],
  );
  TestValidator.equals(
    "same seed replays every layer exactly",
    JSON.stringify(glances()),
    JSON.stringify(first),
  );

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const scaled: IAutoMovieMotionHumanPhasesScaled = {
    type: "scaled",
    duration: 0.6,
    by: "hipHeight",
    reference: 0.92,
  };
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    {
      approach: scaled,
      release: 0,
    },
  );
  TestValidator.predicate(
    "the approach scales with the square root of relative hip height",
    nclose(
      phases.time("contact"),
      0.6 * Math.sqrt(body.measure.hipHeight / 0.92),
      1e-9,
    ),
  );

  TestValidator.predicate(
    "the scaled clock supplies an entered base with tracks",
    AutoMovieMotionHumanBase.entered(context, { phases }).tracks.length > 0,
  );
}
