import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import { testAffordance } from "../internal/test/motions/testAffordance";

/**
 * The harp row stages an open-string passage on the author's score clock.
 *
 * Scenarios:
 * 1. Two MIDI pitches are plucked by their specified hands at unequal offsets.
 * 2. Each published touch meets its differently placed string. The displayed
 *    first pluck replays after a later read. Neither hand takes custody.
 * 3. A neighboring pitch with no string refuses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepare a two-note score through the public harp row and display its pose with the public evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Check literal freestanding material sites, score offsets, decisive event, custody, replay and adjacent missing-string refusal.
 * @evidence contracts/development/common.md#meaningful-documentation Names the score timing, two hand assignments, displayed contacts, replay and missing-string refusal.
 */
describe("handling harp plan", () => {
  test("The harp row stages an open-string passage on the author's score clock", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const keys = [
      {
        name: "note1",
        time: 0.25,
        site: "string69",
        side: "right",
        point: { x: -0.24, y: 1.02, z: 0.34 },
      },
      {
        name: "note2",
        time: 0.625,
        site: "string72",
        side: "left",
        point: { x: 0.24, y: 1.02, z: 0.34 },
      },
    ] as const;
    const harp: IAutoMovieMotionHumanProp = {
      subject: "harp",
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      points: {},
      affordances: keys.map(({ site, point }) =>
        testAffordance(site, "bar", point),
      ),
      fixed: true,
    };
    const params: AutoMovieMotionHumanHandling.IHarp = {
      prop: harp.subject,
      notes: [
        {
          pitch: 69,
          time: 0.25,
          duration: 0.25,
          side: "right",
          digit: "indexTip",
        },
        {
          pitch: 72,
          time: 0.625,
          duration: 0.25,
          side: "left",
          digit: "indexTip",
        },
      ],
      duration: 3,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IHarp> =
      motionActionContext(body, params, {
        posture: {
          root: { x: 0, y: 0, z: 0 },
          yaw: 0,
          pitch: 0,
          roll: 0,
          limbs: {},
          joints: {
            rightUpperArm: [35, 22, 0],
            rightLowerArm: [75, 0, 0],
            leftUpperArm: [35, 22, 0],
            leftLowerArm: [75, 0, 0],
          },
        },
        props: [harp],
        offset: 7,
      });
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanHandling.harp(
      context,
    );
    const play: number = motion.events.find(({ name }) => name === "play")!.time;
    assert.deepEqual(motion.decisive, "note1", "first pluck is decisive");
    assert.ok(nclose(motion.end, 3, 1e-9), "the fixed action lasts 3 s");
    assert.deepEqual(motion.holds, [], "no hand takes instrument custody");
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const inputs: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>[] = motion.inputs.map(
      ({ target }) => AutoMovieMotionHumanFrame.prepareSample(context, { target }),
    );
    const right: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexTip");
    const left: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, "left", "indexTip");
    for (const { name, time, site, point, side } of [keys[0], keys[1], keys[0]]) {
      const t: number = play + time;
      assert.ok(nclose(
          motion.events.find((event) => event.name === name)?.time ?? -1,
          t,
          1e-9,
        ), `${name} keeps its score onset`);
      assert.ok(motion.contacts.some(({ start, end, part, support }) =>
          part === `${side}Hand` && support.kind === "prop" &&
          support.subject === harp.subject && support.point === site &&
          nclose(start * motion.end, t, 1e-9) && nclose(end * motion.end, t, 1e-9),
        ), `${name} publishes an instantaneous material contact`);
      const pose: IAutoMoviePose = display(
        read(
          t,
          inputs.map((input) => input(t)),
        ),
      );
      assert.ok(AutoMovieEngineVector3.distance((side === "left" ? left : right)(pose).point, point) <=
        AutoMovieEngineFilmTolerance.SITE, `${name} displays at its string`);
    }
    const absent: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanHandling.harp({
          ...context,
          params: { ...params, notes: [{ ...params.notes[0]!, pitch: 68 }] },
        }),
    );
    assert.deepEqual([absent?.kind, absent?.axis], ["affordance", "instrument.prop"], "missing intermediate string");
  });
});

/**
 * Pin the prepared string and keyboard performance.
 *
 * Scenarios:
 * 1. A seated player sounds a delayed MIDI note and works the staged damper.
 * 2. The key hold and the pedal rocker keep their own material contacts and
 *    drives on one action clock. The fixed end leaves the two drives released.
 * 3. A stopped note keeps the assigned digit. Open plucks and strums use the
 *    opposite hand. A parked hand may keep holding a separate prop.
 * 4. Playing with an occupied hand or a held instrument refuses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepare the public handling template on the instrument hand fixture and the stock hinged pedal fixture.
 * @evidence contracts/development/testing.md#independent-expectations Check authored note and pedal times, material contact identities and windows, both drive endpoints, and refusal kinds and axes.
 * @evidence contracts/development/common.md#meaningful-documentation Covers fixed score timing, pedal timing, fretted and open-string assignments, and instrument and hand custody.
 */
describe("handling instrument performance plan", () => {
  const EPSILON: number = 1e-9;

  const KEY_TRAVEL: number = 0.004;

  const REST: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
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

  const RIGHT_KEY: IAutoMovieVector3 = { x: -0.24, y: 1.02, z: 0.34 };

  /** Compose a MIDI-labelled test key and the stock hinged damper fixture. */
  function verifyKeyboardAndPedal(body: IAutoMovieMotionHumanBody): void {
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const seat: IAutoMovieMotionHumanSeated.ISeat = {
      at: {
        x: 0,
        y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
        z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    };
    const seating = AutoMovieMotionHumanBase.prepareSeating(standing, { seat });
    const atSeat: IAutoMovieMotionHumanPosture = seating.read(
      seating.times.seated,
    );
    const options: motionActionContext.IOptions = {
      posture: { ...atSeat, joints: { ...atSeat.joints, ...REST.joints } },
      base: { kind: "seated", seat },
      supports: [
        ...standing.entry.supports,
        {
          part: "seat",
          kind: "seat",
          support: { kind: "ground", height: seat.at.y },
        },
      ],
      offset: 7,
    };
    const seated = motionActionContext(body, {}, options);
    const [, ball] = AutoMovieMotionHumanFoot.prepareSockets(seated, { side: "right" })();
    const piano: ReturnType<typeof AutoMovieArchetypeUprightPiano.create> =
      AutoMovieArchetypeUprightPiano.create();
    const plate: IAutoMovieAffordance = piano.affordances.find(
      ({ id }) => id === "damperPedal",
    )!;
    const hinge: IAutoMovieAffordance = piano.affordances.find(
      ({ id }) => id === "damperPedalHinge",
    )!;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      180,
    );
    const pedal: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "damper",
      piano,
      {
        fixed: true,
        position: AutoMovieEngineVector3.subtract(
          ball!.point,
          AutoMovieEngineQuaternion.rotateVector(turn, plate.frame.translation),
        ),
        rotation: turn,
      },
    );
    // Keep the hand fixture at the same root-local location in the seated pose.
    const keyboard: IAutoMovieMotionHumanProp = fixedInstrument("keyboard", [
      testAffordance(
        "key60",
        "button",
        AutoMovieEngineVector3.add(atSeat.root, RIGHT_KEY),
        undefined,
        { travel: KEY_TRAVEL },
      ),
    ]);
    const params: IAutoMovieMotionHumanPlay = {
      instrument: { type: "keys", prop: keyboard.subject, travel: KEY_TRAVEL },
      notes: [
        { pitch: 60, time: 0.25, duration: 0.5, side: "right", digit: "indexTip" },
      ],
      duration: 4,
      pedal: {
        side: "right",
        target: { type: "site", entity: pedal.subject, site: plate.id },
        articulation: "damperPedalHinge",
        presses: [
          { start: 0.5, end: 1.75, share: 0.5 },
          { start: 2.25, end: 2.75, share: 0.25 },
        ],
      },
    };
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanHandling.play(
      motionActionContext(body, params, { ...options, props: [keyboard, pedal] }),
    );
    const onset: number = eventTime(plan, "play") + 0.25;
    const release: number = onset + 0.5;
    assert.deepEqual(plan.decisive, "note1", "the first note is decisive");
    assert.ok(nclose(eventTime(plan, "note1"), onset, EPSILON) &&
      nclose(eventTime(plan, "down1"), 0.5, EPSILON) &&
      nclose(eventTime(plan, "up1"), 1.75, EPSILON) &&
      nclose(eventTime(plan, "down2"), 2.25, EPSILON) &&
      nclose(eventTime(plan, "up2"), 2.75, EPSILON) &&
      nclose(plan.end, 4, EPSILON), "notes run from play and pedal holds run from action zero");
    const key: IAutoMovieMotionHumanPreparedContact | undefined = material(
      plan,
      "keyboard",
      "key60",
    );
    const ballContact: IAutoMovieMotionHumanPreparedContact | undefined = material(
      plan,
      "damper",
      "damperPedal",
    );
    assert.ok(key?.part === "rightHand" && key.region === "indexTipRight" &&
      nclose(key.start * plan.end, onset, EPSILON) && nclose(key.end * plan.end, release, EPSILON), "the same digit stays on the key for the entire note");
    assert.ok(ballContact?.part === "rightFoot" && ballContact.socket === "ball" &&
      nclose(ballContact.start, 0, EPSILON) && nclose(ballContact.end, 1, EPSILON), "the forefoot keeps one plate contact through both presses");
    const keyDrive: IAutoMovieMotionHumanPreparedDrive | undefined = plan.drives.find(
      ({ prop, articulation }): boolean => prop === "keyboard" && articulation === "key60",
    );
    const damperDrive: IAutoMovieMotionHumanPreparedDrive | undefined = plan.drives.find(
      ({ prop, articulation }): boolean => prop === "damper" && articulation === "damperPedalHinge",
    );
    assert.ok(plan.drives.length === 2 && keyDrive !== undefined && damperDrive !== undefined &&
      travelAt(keyDrive.travel, onset, KEY_TRAVEL) &&
      travelAt(keyDrive.travel, release, KEY_TRAVEL) &&
      travelAt(damperDrive.travel, 0.5, 0.5 * hinge.travel!) &&
      travelAt(damperDrive.travel, 1.75, 0.5 * hinge.travel!) &&
      travelAt(damperDrive.travel, 2.25, 0.25 * hinge.travel!) &&
      travelAt(damperDrive.travel, 2.75, 0.25 * hinge.travel!) &&
      (keyDrive.travel.times.at(-1) ?? 0) > release &&
      released(keyDrive.travel) && released(damperDrive.travel) &&
      nclose(damperDrive.travel.times.at(-1) ?? 0, 4, EPSILON), "drives follow the authored holds and release within the action");
    assert.deepEqual(plan.holds, [], "the performance takes custody of neither fixture");
  }

  /** Reuse the instrument hand fixture's known fret and open-string targets. */
  function verifyFretted(body: IAutoMovieMotionHumanBody): void {
    const length: number = 0.64;
    const fromNut: number = length * ((1 - 2 ** (-1 / 12)) + (1 - 2 ** (-2 / 12))) / 2;
    const guitar: IAutoMovieMotionHumanProp = fixedInstrument("guitar", [
      testAffordance(
        "stopped",
        "bar",
        { ...RIGHT_KEY, x: RIGHT_KEY.x + length / 2 - fromNut },
        undefined,
        { length },
      ),
      testAffordance(
        "open",
        "bar",
        { ...RIGHT_KEY, x: -RIGHT_KEY.x - length / 4 },
        undefined,
        { length },
      ),
    ]);
    const params: IAutoMovieMotionHumanPlay = {
      instrument: {
        type: "fretted",
        prop: guitar.subject,
        stop: "right",
        frets: 12,
        strings: [{ site: "stopped", pitch: 40 }],
        sound: "none",
      },
      notes: [
        {
          pitch: 42,
          time: 0.125,
          duration: 0.5,
          side: "right",
          digit: "indexTip",
        },
      ],
    };
    const options: motionActionContext.IOptions = {
      posture: REST,
      props: [guitar],
    };
    const stopped: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanHandling.play(
      motionActionContext(body, params, { ...options, holds: { left: "pick" } }),
    );
    const note: number = eventTime(stopped, "note1");
    const finger: IAutoMovieMotionHumanPreparedContact | undefined = material(
      stopped,
      "guitar",
      "stopped",
    );
    assert.ok(nclose(note - eventTime(stopped, "play"), 0.125, EPSILON) &&
      finger?.part === "rightHand" && finger.region === "indexTipRight" &&
      nclose(finger.start * stopped.end, note, EPSILON) &&
      nclose(finger.end * stopped.end, note + 0.5, EPSILON) &&
      stopped.contacts.every(({ part }): boolean => part !== "leftHand") &&
      stopped.holds.length === 0, "the specified fret finger sustains while the other hand stays free to hold");
    for (const sound of ["pluck", "strum"] as const) {
      const open: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanHandling.play(
        motionActionContext(body, {
          instrument: {
            type: "fretted", prop: guitar.subject, stop: "right", frets: 12,
            strings: [{ site: "open", pitch: 40 }], sound,
          },
          notes: [{ pitch: 40, time: 0, duration: 0.5 }],
        } satisfies IAutoMovieMotionHumanPlay, options),
      );
      const touch: IAutoMovieMotionHumanPreparedContact | undefined = material(
        open,
        "guitar",
        "open",
      );
      assert.ok(touch?.region === "indexTipLeft" &&
        nclose(touch.start * open.end, eventTime(open, "note1"), EPSILON) &&
        nclose(touch.end, touch.start, EPSILON), `the opposite hand ${sound}s the open string on the beat`);
    }
    for (const [holds, axis] of [
      [{ right: "pick" }, "sides"],
      [{ left: guitar.subject }, "instrument.prop"],
    ] as const) {
      const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanHandling.play(
            motionActionContext(body, params, { ...options, holds }),
          ),
      );
      assert.deepEqual([refused?.kind, refused?.axis], ["affordance", axis], "custody refusal");
    }
  }

  /** Place the minimal playing sites in a fixed world frame. */
  function fixedInstrument(
    subject: string,
    affordances: readonly IAutoMovieAffordance[],
  ): IAutoMovieMotionHumanProp {
    return {
      subject,
      frame: {
        position: REST.root,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      points: {},
      shapes: [],
      affordances,
      fixed: true,
    };
  }

  /** Find the published span on the named material. */
  function material(
    plan: IAutoMovieMotionHumanPrepared,
    subject: string,
    point: string,
  ): IAutoMovieMotionHumanPreparedContact | undefined {
    return plan.contacts.find(({ support }): boolean =>
      support.kind === "prop" && support.subject === subject && support.point === point,
    );
  }

  /** Read an action-local cue, failing the time check if it is absent. */
  function eventTime(plan: IAutoMovieMotionHumanPrepared, name: string): number {
    return plan.events.find((event): boolean => event.name === name)?.time ?? -Infinity;
  }

  /** The right segment's constant term is the travel at a hold's key. */
  function travelAt(
    curve: IAutoMovieMotionHumanPreparedCurve,
    time: number,
    expected: number,
  ): boolean {
    const key: number = curve.times.findIndex((t: number): boolean =>
      nclose(t, time, EPSILON),
    );
    return key >= 0 && nclose(curve.coefficients[key * (curve.degree + 1)]!, expected, EPSILON);
  }

  /** Evaluate the last drive segment at its right endpoint. */
  function released(curve: IAutoMovieMotionHumanPreparedCurve): boolean {
    const last: number = curve.times.at(-1)! - curve.times.at(-2)!;
    const rest: number = curve.coefficients.slice(-(curve.degree + 1)).reduce(
      (sum: number, coefficient: number, power: number): number =>
        sum + coefficient * last ** power,
      0,
    );
    return nclose(rest, 0, EPSILON);
  }

  test("Pin the prepared string and keyboard performance", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    verifyKeyboardAndPedal(body);
    verifyFretted(body);
  });
});
