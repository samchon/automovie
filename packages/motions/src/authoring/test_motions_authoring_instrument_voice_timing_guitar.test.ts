import { AutoMovieArchetypeGuitar } from "@automovie/archetypes";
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
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { instrumentVoiceTimingFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/instrumentVoiceTimingFixture";

const { zero: ZERO, contact: CONTACT, rest: REST } = instrumentVoiceTimingFixture;

/**
 * Cross two stock guitar strings at exact seconds in reverse declaration order.
 *
 * Scenarios:
 * 1. The sounding index reaches the body projection of each explicitly selected string.
 * 2. Contact and note events follow the two crossing times rather than the chord's beat.
 * 3. Simultaneous crossings refuse for one index strum.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the reversed crossings and the same-second refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Places a supported stock guitar and reads the public Hand.voice output on its displayed human body.
 * @evidence contracts/development/testing.md#independent-expectations Projects the guitar body's centre onto each actual string to obtain the two expected contact points independently of the prepared wrist and finger curves.
 */
export async function test_motions_authoring_instrument_voice_timing_guitar(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const guitar: ReturnType<typeof AutoMovieArchetypeGuitar.create> = AutoMovieArchetypeGuitar.create();
  const board: IAutoMovieAffordance = guitar.affordances.find(
    ({ id }) => id === "body",
  )!;
  const strings = [
    { site: "string3", pitch: 55 },
    { site: "string2", pitch: 59 },
  ] as const;
  const points: IAutoMovieVector3[] = strings.map(
    ({ site }): IAutoMovieVector3 => {
      const string: IAutoMovieAffordance = guitar.affordances.find(({ id }) => id === site)!;
      const center: IAutoMovieVector3 = string.frame.translation;
      const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        string.frame.rotation,
        { x: 1, y: 0, z: 0 },
      );
      const offset: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(board.frame.translation, center),
        along,
      );
      return AutoMovieEngineVector3.addScaled(center, along, offset);
    },
  );
  const frame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      CONTACT,
      AutoMovieEngineVector3.prepareLerp(points[0]!, points[1]!)(0.5),
    ),
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      offset: 4,
      props: [
        AutoMovieMotionHumanObject.prop("guitar", guitar, {
          ...frame,
          fixed: true,
        }),
      ],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 0.5, fixed: true },
      { name: "play", length: 1.25, fixed: true },
      { name: "return", length: 0.25, fixed: true },
    ],
  });
  const notes = [
    {
      pitch: 55,
      time: 0.25,
      duration: 0.375,
      fretTiming: { site: "string3", stop: 0.125, sound: 0.375 },
    },
    {
      pitch: 59,
      time: 0.25,
      duration: 0.375,
      fretTiming: { site: "string2", stop: 0.125, sound: 0.25 },
    },
  ] as const;
  const request = {
    phases,
    start: "start",
    time: "play",
    end: "return",
    instrument: {
      type: "fretted",
      prop: "guitar",
      frets: 20,
      stop: "left",
      sound: "strum",
      strings,
    },
    notes,
  } as const;
  const part = AutoMovieMotionHumanHand.voice(context, request);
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
  for (const [time, index] of [
    [0.875, 0],
    [0.75, 1],
    [0.875, 0],
  ] as const) {
    const point: IAutoMovieVector3 = tip(
      show(sample(time, [input], undefined, context.entry.posture)),
    ).point;
    assert(
      vclose(
        point,
        AutoMovieEngineVector3.add(frame.position, points[index]!),
        AutoMovieEngineFilmTolerance.RIGID,
      ),
      `crossing of ${strings[index].site} at ${time}`,
    );
  }
  assert.deepEqual(
    part.events.filter(({ name }) => name.startsWith("note")),
    [
      { name: "note1", time: 0.875 },
      { name: "note2", time: 0.75 },
    ],
  );
  assert.deepEqual(
    part.contacts.map(({ support, start }) => [support, start * phases.end]),
    [
      [{ kind: "prop", subject: "guitar", point: "string2" }, 0.75],
      [{ kind: "prop", subject: "guitar", point: "string3" }, 0.875],
    ],
  );
  const together = [
    { ...notes[0], fretTiming: { ...notes[0].fretTiming, sound: 0.25 } },
    notes[1],
  ] as const;
  const simultaneous = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanHand.voice(context, { ...request, notes: together }),
  );
  assert.equal(simultaneous?.kind, "parameter");
  assert.equal(simultaneous?.axis, "notes[1].fretTiming.sound");
}
