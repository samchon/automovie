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
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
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
 * Play the stock guitar at its named fret and soundboard contacts.
 *
 * Scenarios:
 * 1. A stopped string reaches the crossing of the stock fret bar at onset.
 * 2. An open string is sounded at the stock soundboard projection.
 * 3. Two simultaneous stopped notes claiming the same digit are refused.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The public voice, measurement and display entries expose contact and refusal on the stock guitar.
 * @evidence contracts/development/testing.md#independent-expectations The stock fret X-plane and the soundboard's orthogonal projection determine distinct expected points along the tapered string.
 */
export async function test_motions_authoring_instrument_guitar_contact(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const guitar: ReturnType<typeof AutoMovieArchetypeGuitar.create> = AutoMovieArchetypeGuitar.create();
  const string: IAutoMovieAffordance = guitar.affordances.find(
    ({ id }) => id === "string3",
  )!;
  const fret: IAutoMovieAffordance = guitar.affordances.find(
    ({ id }) => id === "fret2",
  )!;
  const board: IAutoMovieAffordance = guitar.affordances.find(
    ({ id }) => id === "body",
  )!;
  const center: IAutoMovieVector3 = string.frame.translation;
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    string.frame.rotation,
    X,
  );
  const stop: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    center,
    along,
    (fret.frame.translation.x - center.x) / along.x,
  );
  const play: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    center,
    along,
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(board.frame.translation, center),
      along,
    ),
  );
  for (const { local, pitch, stopSide, sound, depression } of [
    {
      local: stop,
      pitch: 57,
      stopSide: "right",
      sound: "none",
      depression: 0.002,
    },
    { local: play, pitch: 55, stopSide: "left", sound: "pluck", depression: 0 },
  ] as const) {
    const frame: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.subtract(CONTACT, local),
      rotation: AutoMovieEngineQuaternion.identity(),
    };
    const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "guitar",
      guitar,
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
    const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(
      context,
      {
        phases: [
          { name: "approach", length: 1, fixed: true },
          { name: "beat", length: 1, fixed: true },
          { name: "return", length: 0.5, fixed: true },
        ],
      },
    );
    const instrument: IAutoMovieMotionHumanHand.IVoiceInstrument = {
      type: "fretted",
      prop: "guitar",
      frets: 20,
      stop: stopSide,
      sound,
      strings: [{ site: "string3", pitch: 55 }],
    };
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
      context,
      {
        phases,
        start: "start",
        time: "beat",
        end: "return",
        instrument,
        notes: [
          {
            pitch,
            time: 0,
            duration: 0.25,
            ...(sound === "none" ? { digit: "indexTip" } : {}),
          },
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
    TestValidator.predicate(`the displayed ${sound} contact reaches its authored stock location`,
      AutoMovieEngineVector3.distance(point, { ...CONTACT, y: CONTACT.y - depression }) <=
        AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    TestValidator.equals(
      "the stroke publishes the selected string",
      part.contacts[0]?.support,
      { kind: "prop", subject: "guitar", point: "string3" },
    );
    if (sound === "none") {
      const chord = AutoMovieMotionHumanHand.measureVoice(context, {
        instrument: {
          ...instrument,
          strings: [...instrument.strings, { site: "string2", pitch: 59 }],
        },
        notes: [
          { pitch: 57, time: 0, duration: 0.25, digit: "indexTip" },
          { pitch: 61, time: 0, duration: 0.25, digit: "indexTip" },
        ],
      });
      TestValidator.predicate(
        "a single digit cannot stop two notes of the same chord",
        !chord.success && chord.kind === "reach" && chord.axis === "notes[1]",
      );
    }
  }
}

type Instant = "start" | "approach" | "beat" | "return" | "end";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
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
