import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { instrumentGuitarVoiceFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/instrumentGuitarVoiceFixture";

/**
 * Place the visible preparation and follow-through independently of sounding times.
 *
 * Scenarios:
 * 1. The sounding fingertip descends from the first hover, crosses two strings in
 *    reverse order at their exact seconds and lifts to the last hover on the authored clock.
 * 2. Reject an envelope with a start on its first crossing, an unplayed chord beat,
 *    and two overlapping envelopes for the same hand.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the distinct sounding and movement times and invalid envelopes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public command on a fixed stock guitar and reads the shown sounding tip before, during and after its crossings.
 * @evidence contracts/development/testing.md#independent-expectations The stock projection onto each string and the default 15 mm hover determine the four material points independently of the prepared tracks.
 */
export async function test_motions_authoring_instrument_guitar_strum_envelope(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fixture = instrumentGuitarVoiceFixture(body, "left");
  const notes: readonly IAutoMovieMotionHumanHand.IVoiceNote[] = [
    {
      pitch: 55,
      time: 0.25,
      duration: 0.5,
      fretTiming: { stop: 0.25, sound: 0.375, site: "string3" },
    },
    {
      pitch: 59,
      time: 0.25,
      duration: 0.5,
      fretTiming: { stop: 0.25, sound: 0.5, site: "string2" },
    },
  ];
  const strum: IAutoMovieMotionHumanHand.IVoiceStrum = {
    time: 0.25,
    start: 0.125,
    end: 0.625,
  };
  const request = {
    phases: fixture.phases,
    start: "start",
    time: "play",
    end: "return",
    instrument: fixture.instrument,
    notes,
    strums: [strum],
  } as const;
  const part = AutoMovieMotionHumanHand.voice(fixture.context, request);
  const display = fixture.display(part);
  const tip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  const first: IAutoMovieVector3 = fixture.sound("string3");
  const last: IAutoMovieVector3 = fixture.sound("string2");
  const hover: number = 0.015;
  const bound: number = AutoMovieEngineFilmTolerance.RIGID;
  for (const [time, point] of [
    [1.125, { ...last, y: last.y + hover }],
    [0.875, first], [1, last],
    [0.625, { ...first, y: first.y + hover }],
    [0.875, first],
  ] as const)
    assert(vclose(tip(display(time)).point, point, bound), `visible strum key at ${time} s`);
  for (const [time, crossing] of [
    [0.75, first],
    [1.0625, last],
  ] as const) {
    const height: number = tip(display(time)).point.y - crossing.y;
    assert(
      bound < height && height < hover - bound,
      `visible motion between the crossing and hover at ${time} s`,
    );
  }
  assert.deepEqual(
    part.events.filter(
      ({ name }) => name.startsWith("note") || name.startsWith("strum"),
    ),
    [
      { name: "note1", time: 0.875 },
      { name: "note2", time: 1 },
      { name: "strumStart1", time: 0.625 },
      { name: "strumEnd1", time: 1.125 },
    ],
  );

  const following: IAutoMovieMotionHumanHand.IVoiceNote = {
    pitch: 55,
    time: 0.875,
    duration: 0.375,
    fretTiming: { stop: 0.875, sound: 1, site: "string3" },
  };
  const clashes = [
    { notes, strums: [{ ...strum, start: 0.375 }], axis: "strums[0]" },
    { notes, strums: [{ ...strum, time: 0.5 }], axis: "strums[0].time" },
    {
      notes: [...notes, following],
      axis: "strums[1]",
      strums: [
        { ...strum, end: 0.75 },
        { time: 0.875, start: 0.6875, end: 1.125 },
      ],
    },
  ] as const;
  for (const { notes, strums, axis } of clashes) {
    const failure = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHand.voice(fixture.context, {
        ...request,
        notes,
        strums,
      }),
    );
    assert.equal(failure?.kind, "parameter");
    assert.equal(failure?.axis, axis);
  }
}
