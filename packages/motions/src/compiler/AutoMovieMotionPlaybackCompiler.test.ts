import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionPlaybackCompiler,
} from "../index";

const ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;
const PROPS: readonly IAutoMovieMotionHumanProp[] = [{
  subject: "marker",
  frame: {
    position: { x: 1, y: 0.5, z: -2 },
    rotation: ROTATION,
  },
  points: {},
}];

let body: IAutoMovieMotionHumanBody;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function performance(): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "tracks",
    performers: [{
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [...PROPS],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1, sway: 0 },
    }).node,
  });
}

describe("AutoMovieMotionPlaybackCompiler tracks", (): void => {
  test("bakes each distinct requested second with cloned poses, prop frames and verdicts", (): void => {
    const source = performance();
    const baked = AutoMovieMotionPlaybackCompiler.bake({
      source: {
        performance: source,
        paths: { a: "scene/a" },
        start: 0.25,
        end: 0.75,
      },
      times: [0, 0.25, 0.25, 0.5],
      props: ["marker", "marker"],
    });
    assert.deepEqual(baked.samples.map(({ time }) => time), [0, 0.25, 0.5]);
    assert.deepEqual(Object.keys(baked.samples[0]!.poses), ["a"]);
    assert.deepEqual(Object.keys(baked.samples[0]!.props), ["marker"]);
    const atQuarter = baked.samples[1]!;
    const sourcePose = source.pose("a")(0.5);
    assert.deepEqual(atQuarter.poses["a"], sourcePose);
    const marker: IAutoMovieRigidTransform = source.prop("marker")(0.5);
    assert.deepEqual(atQuarter.props["marker"], marker);
    assert.notEqual(atQuarter.poses["a"], sourcePose);
    assert.notEqual(atQuarter.props["marker"], marker);
    (atQuarter.props["marker"] as { position: { x: number } }).position.x = 99;
    assert.equal(source.prop("marker")(0.5).position.x, marker.position.x);
    assert.ok(Array.isArray(baked.verdicts.findings));
    assert.ok(baked.verdicts.coverage !== undefined);
    assert.throws(
      () => AutoMovieMotionPlaybackCompiler.bake({
        source: {
          performance: source,
          paths: { a: "scene/a" },
          start: 0.25,
          end: 0.75,
        },
        times: [0.6],
        props: [],
      }),
      RangeError,
    );
  });

  test("hydrates exact sample lookup and refuses duplicate or missing seconds", (): void => {
    const source = performance();
    const baked = AutoMovieMotionPlaybackCompiler.bake({
      source: { performance: source, paths: { a: "scene/a" } },
      times: [0, 0.75],
      props: ["marker"],
    });
    const playback = AutoMovieMotionPlaybackCompiler.hydrate(baked);
    assert.deepEqual(playback.verdicts, baked.verdicts);
    assert.equal(playback.time(0), baked.samples[0]);
    assert.deepEqual(playback.time(0.75), baked.samples[1]);
    assert.throws(() => playback.time(0.5), RangeError);
    assert.throws(
      () => AutoMovieMotionPlaybackCompiler.hydrate({
        ...baked,
        samples: [baked.samples[0]!, baked.samples[0]!],
      }),
      /Duplicate motion sample/,
    );
  });
});
