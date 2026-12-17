import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPulses,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { createHumanActionIntent } from "../../human-action-chain/createHumanActionIntent";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { compileHumanComposition } from "../composition/compileHumanComposition";
import { compileMotionFilm } from "./compileMotionFilm";

type Input = IAutoMovieMotionHumanPerformance.IInput;

let body: IAutoMovieMotionHumanBody;
beforeAll(async () => {
  body = await humanFixtureBody("m-average");
});

/** Stay as the action is entered for some seconds. */
function hold(seconds: number, anchor?: string): IAutoMovieComposition {
  const playing: IAutoMovieMotionHumanPlaying = {
    name: "stand",
    params: {},
    ...(anchor === undefined ? {} : { anchor }),
    template: (
      context: IAutoMovieMotionHumanActionContext,
    ): ReturnType<ReturnType<typeof compileHumanComposition>> =>
      compileHumanComposition({
        type: "human",
        timing: {
          type: "sequence",
          props: {
            phases: [{ name: "held", length: seconds, fixed: true, event: false }],
          },
        },
        base: { type: "entered", props: {} },
        parts: [],
        policy: {},
      })(context),
  };
  return { type: "intent", intent: createHumanActionIntent("ann", playing) };
}

function film(
  parts: IAutoMovieComposition[],
  extra: Partial<Input> = {},
): Input {
  return {
    seed: "film",
    performers: [
      {
        subject: "ann",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: { type: "sequence", parts },
    ...extra,
  };
}

const SECONDS: readonly number[] = [0, 0.7, 1.3, 2, 2.9];

/** A nod of a second and a half. */
const NOD: IAutoMovieMotionHumanPulses = {
  name: "nod",
  time: 0,
  duration: 1.5,
  amplitude: 1,
  pulses: [
    {
      angles: [{ bone: "head", x: 10 }],
      pattern: {
        type: "keys",
        keys: [
          { value: 0 },
          { share: 0.5, value: 1 },
          { share: 1, value: 0 },
        ],
      },
    },
  ],
};

function bones(
  playback: IAutoMovieMotionHumanPlayback,
): readonly IAutoMovieResolvedBones[] {
  return SECONDS.map(playback.bones("ann"));
}

describe("a compiled film", () => {
  test("plays its actions one after another and shows the same frame in any order of reads", () => {
    const playback: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(1), hold(2)]),
    );
    assert.deepEqual(playback.errors, []);
    assert.equal(playback.end, 3);
    assert.deepEqual(
      playback.schedule.entries.map(({ start, end }) => [start, end]),
      [
        [0, 1],
        [1, 3],
      ],
    );
    const pose: (t: number) => IAutoMoviePose = playback.pose("ann");
    const forward: readonly IAutoMoviePose[] = SECONDS.map(pose);
    const backward: readonly IAutoMoviePose[] = [...SECONDS]
      .reverse()
      .map(pose)
      .reverse();
    assert.deepEqual(backward, forward);
    assert.equal(playback.pose("ann"), pose);
  });

  test("repeats itself from equal input", () => {
    const input: Input = film([hold(3)], {
      layers: { ann: [{ type: "breath" }] },
    });
    assert.deepEqual(
      bones(compileMotionFilm(input)),
      bones(compileMotionFilm(input)),
    );
  });

  test("names the instants of a declared cue track and keeps the rows before a refused one", () => {
    const playback: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(3)], {
        cues: {
          rows: {
            type: "sectionWave",
            wave: { type: "metres", distances: [0, 10], start: 1, speed: 20 },
          },
          broken: {
            type: "sectionWave",
            wave: { type: "seconds", times: [1, 3, 2] },
          },
        },
      }),
    );
    const at = playback.time({ of: "rows", event: "section", index: 1 });
    assert.ok(at.success);
    assert.equal(at.value, 1.5);
    assert.deepEqual(
      playback.errors.map(({ axis }: IAutoMovieMotionError) => axis),
      ["cues.broken.times[2]"],
    );
    const kept = playback.time({ of: "broken", event: "section", index: 1 });
    assert.ok(kept.success && kept.value === 3);
  });
});

describe("a declared layer", () => {
  test("breathes with the trunk and leaves the planted feet where they stand", () => {
    const still: readonly IAutoMovieResolvedBones[] = bones(
      compileMotionFilm(film([hold(3)])),
    );
    const breathing: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(3)], { layers: { ann: [{ type: "breath" }] } }),
    );
    assert.deepEqual(breathing.errors, []);
    const moved: readonly IAutoMovieResolvedBones[] = bones(breathing);
    const feet = (frame: IAutoMovieResolvedBones): readonly number[] =>
      (["leftFoot", "rightFoot"] as const).flatMap((bone) => {
        const { x, y, z }: IAutoMovieVector3 =
          frame[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
        return [x, y, z];
      });
    moved.forEach((frame, i) =>
      feet(frame).forEach((value, axis) =>
        assert.ok(Math.abs(value - feet(still[i]!)[axis]!) < 1e-6),
      ),
    );
    assert.notDeepEqual(
      moved.map((frame) => frame[AutoMovieCoreBoneIndex.neck]),
      still.map((frame) => frame[AutoMovieCoreBoneIndex.neck]),
    );
  });

  test("starts a display at the event of an action and reports only the display it refuses", () => {
    const plain: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(1), hold(3, "second")]),
    );
    const laughing: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(1), hold(3, "second")], {
        layers: {
          ann: [
            {
              type: "affect",
              displays: [
                { ...NOD, time: { of: "second", event: "start" } },
                { ...NOD, time: 0, duration: 0 },
              ],
            },
          ],
        },
      }),
    );
    assert.deepEqual(
      laughing.errors.map(({ axis, performer }) => [axis, performer]),
      [["duration", "ann"]],
    );
    const shown: (t: number) => IAutoMoviePose = laughing.pose("ann");
    const bare: (t: number) => IAutoMoviePose = plain.pose("ann");
    assert.deepEqual(shown(0.9), bare(0.9));
    assert.notDeepEqual(shown(1.6), bare(1.6));
    assert.deepEqual(shown(3.5), bare(3.5));
  });
});

describe("a continued film", () => {
  test("keeps every frame before the join and plays the replacement after it", () => {
    const source: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(1), hold(2)]),
    );
    const joined: ReturnType<IAutoMovieMotionHumanPlayback["continue"]> =
      source.continue(0.5, 1, hold(4));
    assert.ok(joined.success);
    assert.equal(joined.value.branchStart, 1);
    assert.equal(joined.value.branch.end, 5);
    assert.deepEqual(
      [0, 0.4, 0.9].map(joined.value.branch.pose("ann")),
      [0, 0.4, 0.9].map(source.pose("ann")),
    );
  });

  test("refuses a join without a head, a tail, a replacement or a film second, and keeps the source", () => {
    const source: IAutoMovieMotionHumanPlayback = compileMotionFilm(
      film([hold(1), hold(2)]),
    );
    const empty: IAutoMovieComposition = { type: "sequence", parts: [] };
    for (const [time, kept, suffix] of [
      [0, 0, hold(1)],
      [0, 2, hold(1)],
      [-0.5, 1, hold(1)],
      [0, 1, empty],
      [1, 1, hold(1)],
    ] as const) {
      const refused: ReturnType<IAutoMovieMotionHumanPlayback["continue"]> =
        source.continue(time, kept, suffix);
      assert.ok(!refused.success);
      assert.equal(refused.errors.length, 1);
      assert.equal(refused.value?.source, source);
      assert.equal(refused.value?.branch, null);
    }
  });
});
