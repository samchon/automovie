import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { instrumentGuitarVoiceFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/instrumentGuitarVoiceFixture";
import { prepareGuitarChordGap } from "../../../../tooling/test-runner/src/support/motions/authoring/prepareGuitarChordGap";

/**
 * Show a two-finger stopped chord and the opposite hand sounding its strings.
 *
 * Scenarios:
 * 1. The index and middle finger approach from relaxed flexion and hold two stock
 *    fret crossings. Read both tips on the hold and capsule gaps at 60 Hz
 *    through the approach and hold.
 * 2. The other hand reaches four consecutive stock soundboard crossings at the authored
 *    seconds. Reversed string numbering mirrors both hands on the same stock placement.
 * 3. One finger cannot hold both stopped notes. Shuffled playback performs no new fits.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the held material contacts, physical clearance, sounding hand and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Hand.voice and reads both hands through the assembled motion's public evaluator, displayed posture and body surfaces.
 * @evidence contracts/development/testing.md#independent-expectations Solves the expected fret X plane and soundboard's string projection from the stock geometry and compares displayed capsule spine distances with their radii.
 */
export async function test_motions_authoring_instrument_guitar_chord(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The passage starts at 0.5 s. The fret stops are held from 0.625 through 1.25 s.
  const hold: readonly [number, number] = [0.625, 1.25];
  const crossings: readonly number[] = [0.875, 0.9375, 1, 1.0625];
  const times: readonly number[] = [
    hold[1],
    ...crossings,
    hold[0],
    ...Array.from({ length: 38 }, (_, index: number): number => (38 + index) / 60),
    hold[0],
  ];
  for (const stopping of ["left", "right"] as const) {
    const sounding = stopping === "left" ? "right" : "left";
    // Lay the fretboard across the palm and let the fingers point along the neck.
    // At fret 12 the two played strings span 30 mm, close to the rig's natural
    // index-to-middle width. The board remains in front of the sounding hand.
    const fret: number = 12;
    const fixture = instrumentGuitarVoiceFixture(body, stopping, {
      fret,
      yaw: -90,
      point: { x: 0, y: 1.12, z: 0.52 },
      joints: {
        [`${stopping}IndexProximal`]: [35, 0, 0],
        [`${stopping}IndexIntermediate`]: [30, 0, 0],
        [`${stopping}IndexDistal`]: [20, 0, 0],
        [`${stopping}MiddleProximal`]: [35, 0, 0],
        [`${stopping}MiddleIntermediate`]: [30, 0, 0],
        [`${stopping}MiddleDistal`]: [20, 0, 0],
      },
    });
    const gap: (pose: IAutoMoviePose) => number = prepareGuitarChordGap(
      body,
      stopping,
    );
    assert(
      gap(fixture.context.entry.pose) > 0,
      `${stopping} entry digits are separate`,
    );
    const sites = stopping === "left"
      ? ["string5", "string4", "string3", "string2"] as const
      : ["string2", "string3", "string4", "string5"] as const;
    const timing = sites.map((site, index: number) => ({
      stop: 0.125,
      sound: 0.375 + index / 16,
      site,
    }));
    const common = { time: 0.25, duration: 0.5 };
    const notes = [
      { ...common, pitch: 45 + fret, digit: "indexTip", fretTiming: timing[0]! },
      { ...common, pitch: 50, fretTiming: timing[1]! },
      { ...common, pitch: 55, fretTiming: timing[2]! },
      {
        ...common,
        pitch: 59 + fret,
        digit: "middleTip",
        fretTiming: timing[3]!,
      },
    ] as const satisfies readonly IAutoMovieMotionHumanHand.IVoiceNote[];
    const request = {
      phases: fixture.phases,
      start: "start",
      time: "play",
      end: "return",
      instrument: fixture.instrument,
      notes,
    } as const;
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
      fixture.context,
      request,
    );
    const display = fixture.display(part);
    const preparationWork: number = fixture.work.length;
    assert(
      preparationWork > 0,
      "record the command's preparation before displaying the chord",
    );
    const index = AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      stopping,
      "indexTip",
    );
    const middle = AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      stopping,
      "middleTip",
    );
    const strum = AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      sounding,
      "indexTip",
    );
    const firstStop: IAutoMovieVector3 = fixture.stop(sites[0], fret);
    const lastStop: IAutoMovieVector3 = fixture.stop(sites[3], fret);
    for (const time of times) {
      const pose: IAutoMoviePose = display(time);
      assert(
        vclose(index(pose).point, firstStop, AutoMovieEngineFilmTolerance.RIGID),
        `${stopping} index at ${time}`,
      );
      assert(
        vclose(middle(pose).point, lastStop, AutoMovieEngineFilmTolerance.RIGID),
        `${stopping} middle at ${time}`,
      );
      assert(
        gap(pose) >= -1e-6,
        `${stopping} phalanx capsules overlap at ${time}`,
      );
    }
    for (let frame: number = 0; frame / 60 < hold[0]; ++frame) {
      const time: number = frame / 60;
      assert(
        gap(display(time)) >= -1e-6,
        `${stopping} phalanx capsules overlap at ${time}`,
      );
    }
    for (const [index, time] of crossings.entries())
      assert(vclose(strum(display(time)).point, fixture.sound(sites[index]!), AutoMovieEngineFilmTolerance.RIGID),
        `${sounding} sounding contact at ${time}`,
      );
    assert.deepEqual(
      part.events.filter(({ name }) => name.startsWith("note")),
      crossings.map((time: number, index: number) => ({
        name: `note${index + 1}`,
        time,
      })),
    );
    assert.equal(
      fixture.work.length,
      preparationWork,
      "shuffled and repeated display does no fitting or searching",
    );

    const collision = AutoMovieMotionHumanHand.measureVoice(fixture.context, {
      ...request,
      notes: [...notes.slice(0, 3), { ...notes[3], digit: "indexTip" }],
    });
    assert(
      !collision.success && collision.kind === "reach" && collision.axis === "notes[3]",
      "a simultaneous guitar chord cannot reuse the index finger",
    );
  }
}
