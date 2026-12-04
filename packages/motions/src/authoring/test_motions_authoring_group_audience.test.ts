import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGroup,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * Check projected wave timing and seeded applause schedules for a group.
 *
 * Scenarios:
 * 1. Wave timing follows the seats' projected distances and the authored cue width.
 * 2. Applause preserves seeded solo and synchronized beats within its window.
 */
export async function test_motions_authoring_group_audience(): Promise<void> {
  await checkAudienceWave();
  await checkAudienceApplause();
}

/**
 * Pins the projected stadium cue and the stand-to-sit phrase in seat order.
 *
 * Scenarios:
 *
 * 1. At 12 m/s the seat 12 m ahead rises one second later. The 9 m width
 *    occupies 0.75 s, with a peak midway through it.
 * 2. A seat behind the origin starts on the opening cue. Across-row and
 *    altitude offsets do not change a cue.
 * 3. Authored speed and width change the onset and interval respectively.
 * 4. Zero speed and negative width refuse on their respective axes.
 */
async function checkAudienceWave(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble =
    AutoMovieMotionHumanGroup.create({
      id: "stand",
      seed: "stadium",
      count: 3,
      bodies: [body],
      places: [
        { at: { x: 7, y: 3, z: 22 }, yaw: 90 },
        { at: { x: 1, y: 2, z: 10 }, yaw: 90 },
        { at: { x: 3, y: 1, z: 7 }, yaw: 90 },
      ],
    });
  const wave: IAutoMovieMotionHumanGroup.IWave = {
    ensemble,
    from: { x: 1, y: 0, z: 10 },
    direction: { x: 0, y: 0, z: 1 },
    time: 9,
  };
  const expected: IAutoMovieMotionHumanGroup.IRaised[] = [
    { member: 0, rise: 10, peak: 10.375, down: 10.75 },
    { member: 1, rise: 9, peak: 9.375, down: 9.75 },
    { member: 2, rise: 9, peak: 9.375, down: 9.75 },
  ];
  const raised: readonly IAutoMovieMotionHumanGroup.IRaised[] =
    AutoMovieMotionHumanGroup.wave(wave);
  assert.deepEqual(raised.length, expected.length, "one phrase per seat");
  for (const [index, timing] of expected.entries()) {
    const actual: IAutoMovieMotionHumanGroup.IRaised = raised[index]!;
    assert.ok(
      actual.member === timing.member &&
    nclose(actual.rise, timing.rise, 1e-9) &&
    nclose(actual.peak, timing.peak, 1e-9) &&
    nclose(actual.down, timing.down, 1e-9),
      `seat ${index} rise, peak and down`,
    );
  }
  const authored: IAutoMovieMotionHumanGroup.IRaised =
    AutoMovieMotionHumanGroup.wave({ ...wave, speed: 6, width: 3 })[0]!;
  assert.ok(
    nclose(authored.rise, 11, 1e-9) &&
    nclose(authored.peak, 11.25, 1e-9) &&
    nclose(authored.down, 11.5, 1e-9),
    "6 m/s and 3 m width produce a two-second delay and a half-second phrase",
  );
  assert.throws(
    () => AutoMovieMotionHumanGroup.wave({ ...wave, speed: 0 }),
    parameter("speed"),
  );
  assert.throws(
    () => AutoMovieMotionHumanGroup.wave({ ...wave, width: -1 }),
    parameter("width"),
  );
  assert.throws(
    () => AutoMovieMotionHumanGroup.wave({ ...wave, width: Infinity }),
    parameter("width"),
  );
}

/**
 * Pins solo and synchronized clap tracks at the audience entry.
 *
 * Scenarios:
 *
 * 1. Fully synchronized members share a 2 Hz beat at the authored cue.
 * 2. Solo members keep their own phases and rates when another member joins.
 * 3. Partial synchronization chooses the solo or shared track per member.
 * 4. Claps stay in the half-open window. Bad windows, synchrony and cue
 *    capacity refuse before scheduling.
 */
async function checkAudienceApplause(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble = audience(24);
  const props: IAutoMovieMotionHumanGroup.IApplause = {
    ensemble,
    start: 5,
    end: 6,
  };
  const synced: readonly IAutoMovieMotionHumanGroup.IClaps[] =
    AutoMovieMotionHumanGroup.applause({ ...props, sync: 1 });
  const solo: readonly IAutoMovieMotionHumanGroup.IClaps[] =
    AutoMovieMotionHumanGroup.applause(props);
  const extended: readonly IAutoMovieMotionHumanGroup.IClaps[] =
    AutoMovieMotionHumanGroup.applause({ ...props, ensemble: audience(25) });
  const mixed: readonly IAutoMovieMotionHumanGroup.IClaps[] =
    AutoMovieMotionHumanGroup.applause({ ...props, sync: 0.5 });
  assert.deepEqual(solo.length, 24, "one clap track per seat");
  assert.ok(nclose(solo[0]!.claps[0]!, 5, 1e-9), "member zero opens the applause");
  const commonBeat: readonly number[] = [5, 5.5];
  for (const [index, { member, claps }] of solo.entries()) {
    const period: number = claps[1]! - claps[0]!;
    assert.ok(
      member === index &&
    extended[index]!.member === member &&
    matching(claps, extended[index]!.claps) &&
    period >= 1 / 4.4 - 1e-9 &&
    period <= 1 / 3.6 + 1e-9 &&
    claps.every((t: number): boolean => props.start <= t && t < props.end),
      `member ${member} retains the seeded solo track`,
    );
    assert.ok(
      synced[index]!.member === member &&
    matching(synced[index]!.claps, commonBeat),
      `member ${member} locks to two claps on the opening second`,
    );
    assert.ok(
      mixed[index]!.member === member &&
    (matching(mixed[index]!.claps, claps) ||
        matching(mixed[index]!.claps, commonBeat)),
      `member ${member} in partial synchrony chooses one planned track`,
    );
  }
  const joining: number = mixed.filter((part) =>
    matching(part.claps, commonBeat),
  ).length;
  assert.ok(
    joining > 0 && joining < ensemble.members.length,
    "partial synchrony keeps both solo and common beats",
  );
  assert.throws(
    () => AutoMovieMotionHumanGroup.applause({ ...props, sync: 1.01 }),
    parameter("sync"),
  );
  assert.throws(
    () => AutoMovieMotionHumanGroup.applause({ ...props, start: -Infinity }),
    parameter("start"),
  );
  assert.throws(
    () => AutoMovieMotionHumanGroup.applause({ ...props, end: props.start }),
    parameter("end"),
  );
  assert.ok(
    throwsError(() => AutoMovieMotionHumanGroup.applause({ ...props, sync: 1, end: 2 ** 32 }), "array capacity"),
    "a track beyond array capacity refuses before allocating claps",
  );

  function audience(count: number): IAutoMovieMotionHumanEnsemble.IEnsemble {
    return AutoMovieMotionHumanGroup.create({
      id: "seats",
      seed: "closing-night",
      count,
      bodies: [body],
      places: Array.from(
        { length: count },
        (_: unknown, index: number): IAutoMovieMotionHumanEnsemble.IPlace => ({
          at: { x: index, y: 0, z: 0 },
          yaw: 0,
        }),
      ),
    });
  }
}

/** Match clap times to within film-clock rounding, in seconds. */
function matching(a: readonly number[], b: readonly number[]): boolean {
  return (
    a.length === b.length &&
    a.every((t: number, index: number): boolean => nclose(t, b[index]!, 1e-9))
  );
}

/** Recognize the named parameter refusal. */
function parameter(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis;
}
