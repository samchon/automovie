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
  IAutoMovieMotionHumanHand,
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
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { instrumentVoiceTimingFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/instrumentVoiceTimingFixture";

const { zero: ZERO, contact: CONTACT, rest: REST } = instrumentVoiceTimingFixture;

/**
 * Play a piano key with independent contact, depression, hold and release boundaries.
 *
 * Scenarios:
 * 1. The index follows the physical key at ramp endpoints and midpoints on a displaced clock.
 * 2. The drive and contact span retain the authored physical keys, with the note at peak travel.
 * 3. An authored stroke can turn immediately at its peak. A later attack cannot claim the
 *    same key while it is still returning from the previous stroke.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the physical timing and an overlapping-key refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises Hand.voice and Hand.measureVoice with a stock instrument and reads the displayed fitted fingertip and output keys directly.
 * @evidence contracts/development/testing.md#independent-expectations Uses the piano state's own button translation to locate the expected key at every authored boundary and half travel without reading the command's goal or fit.
 */
export async function test_motions_authoring_instrument_voice_timing_piano(): Promise<void> {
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
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      offset: 4,
      props: [
        AutoMovieMotionHumanObject.prop("piano", piano, {
          ...frame,
          fixed: true,
        }),
      ],
    },
  );
  const instrument: IAutoMovieMotionHumanHand.IVoiceInstrument = {
    type: "keys",
    prop: "piano",
    travel,
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 0.5, fixed: true },
      { name: "play", length: 1.25, fixed: true },
      { name: "return", length: 0.25, fixed: true },
    ],
  });
  const note = {
    pitch: 60,
    time: 0.25,
    duration: 0.125,
    side: "right",
    digit: "indexTip",
    keyTiming: { attack: 0.125, released: 0.625 },
  } as const;
  const part = AutoMovieMotionHumanHand.voice(context, {
    phases,
    start: "start",
    time: "play",
    end: "return",
    instrument,
    notes: [note],
  });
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
  for (const [time, share] of [
    [1, 0.5],
    [0.625, 0],
    [0.875, 1],
    [0.6875, 0.5],
    [1.125, 0],
    [0.75, 1],
    [1, 0.5],
  ] as const) {
    const point: IAutoMovieVector3 = tip(
      show(sample(time, [input], undefined, context.entry.posture)),
    ).point;
    assert(
      vclose(
        point,
        { ...CONTACT, y: CONTACT.y - share * travel },
        AutoMovieEngineFilmTolerance.RIGID,
      ),
      `key contact at ${time}`,
    );
  }
  assert.deepEqual(
    part.events.filter(({ name }) => name === "note1"),
    [{ name: "note1", time: 0.75 }],
  );
  assert.deepEqual(part.drives[0]?.travel.times, [0.625, 0.75, 0.875, 1.125]);
  assert(nclose(part.contacts[0]!.start * phases.end, 0.625, 1e-12));
  assert(nclose(part.contacts[0]!.end * phases.end, 1.125, 1e-12));
  const turn = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument,
    notes: [{ ...note, duration: 0 }],
  });
  assert(turn.success && nclose(turn.duration, 0.375, 1e-12));
  const repeated = [
    note,
    { ...note, time: 0.75, keyTiming: { attack: 0.5, released: 1 } },
  ] as const;
  const overlap = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument,
    notes: repeated,
  });
  assert(
    !overlap.success && overlap.kind === "reach" && overlap.axis === "notes[1]",
  );
}
