import { AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandVoiceKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * Voice MIDI pitches on the stock upright piano's ordinal keys.
 *
 * Scenarios:
 * 1. The two end pitches and middle C bind keys 1, 88 and 40.
 * 2. A pitch below the stock keyboard refuses instead of naming another site.
 * 3. The displayed fingertip reaches middle C at onset and publishes its key drive.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify the keyboard range, the refusal and the displayed onset.
 * @evidence contracts/development/testing.md#behavioral-verification Public measurement and displayed voice playback read a stock instrument placed through the prop command.
 * @evidence contracts/development/testing.md#independent-expectations The endpoints and middle C of the 88-key keybed fix the MIDI map independently of playback, and the button travel fixes the depressed contact.
 */
export async function test_motions_authoring_instrument_piano_contact(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const piano: ReturnType<typeof AutoMovieArchetypeUprightPiano.create> = AutoMovieArchetypeUprightPiano.create();
  const key: IAutoMovieAffordance = piano.affordances.find(
    ({ id }) => id === "key40",
  )!;
  const travel: number = key.travel!;
  const frame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(CONTACT, key.frame.translation),
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "piano",
    piano,
    { ...frame, fixed: true },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      props: [prop],
    },
  );
  const instrument: IAutoMovieMotionHumanHandVoiceKeys = {
    type: "keys",
    prop: "piano",
    travel,
  };
  const pitches: readonly number[] = [21, 60, 108];
  const measured = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument,
    notes: pitches.map((pitch: number, index: number) => ({
      pitch,
      time: index,
      duration: 0.25,
    })),
  });
  TestValidator.equals(
    "stock MIDI pitches bind the ordinal key labels",
    measured.success ? measured.notes.map(({ site }) => site) : measured,
    ["key1", "key40", "key88"],
  );
  const tooLow = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument,
    notes: [{ pitch: 20, time: 0, duration: 0.25 }],
  });
  TestValidator.predicate(
    "the stock piano starts at A0",
    !tooLow.success && tooLow.kind === "parameter" && tooLow.axis === "notes[0].pitch",
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1, fixed: true },
      { name: "beat", length: 1, fixed: true },
      { name: "return", length: 0.5, fixed: true },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
    context,
    {
      phases,
      start: "start",
      time: "beat",
      end: "return",
      instrument,
      notes: [
        { pitch: 60, time: 0, duration: 0.25, side: "right", digit: "indexTip" },
      ],
    },
  );
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const show = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const tip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  const input: IAutoMovieMotionFrameSample = {
    transform: frame,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
  const onset: number = phases.time("beat");
  const point: IAutoMovieVector3 = tip(
    show(sample(onset, [input], undefined, context.entry.posture)),
  ).point;
  TestValidator.predicate("the displayed index reaches the depressed key",
    AutoMovieEngineVector3.distance(point, { ...CONTACT, y: CONTACT.y - travel }) <=
      AutoMovieEngineFilmTolerance.REFINEMENT,
  );
  TestValidator.equals(
    "the command drives the same ordinal key",
    part.drives[0]?.articulation,
    "key40",
  );
}

const CONTACT: IAutoMovieVector3 = { x: -0.24, y: 1.02, z: 0.34 };
const REST: IAutoMovieMotionHumanPosture = {
  root: ZERO,
  yaw: 0,
  pitch: 0,
  roll: 0,
  limbs: {},
  joints: {
    leftUpperArm: [35, 22, 0],
    leftLowerArm: [75, 0, 0],
    rightUpperArm: [35, 22, 0],
    rightLowerArm: [75, 0, 0],
  },
};
