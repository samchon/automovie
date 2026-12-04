import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  AutoMovieMotionSampleSide,
  IAutoMovieClip,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionInterval,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_motion_playback_time(): void {
  const playback: Playback = {
    source: { start: 0, end: 2 },
    placement: { offset: 10, scale: 2 },
    parent: { start: 10, end: 18 },
    loop: "repeat",
  };
  check(prepare(playback), [
    ["both", 19, 2, "before", 0],
    ["after", 14, 0, "after", 0.5],
    ["before", 14, 2, "before", 0.5],
    ["both", 14, 0, "after", undefined],
    ["both", 13, 1.5, "both", 0.5],
    ["before", 18, 2, "before", 0.5],
    ["after", 18, 2, "before", 0],
    ["both", 18, 2, "before", undefined],
    ["before", 10, 0, "after", 0],
    ["after", 10, 0, "after", 0.5],
    ["both", 10, 0, "after", undefined],
    ["before", Infinity, 2, "before", 0],
    ["after", -Infinity, 0, "after", 0],
  ]);
  check(prepare({ ...playback, loop: "mirror" }), [
    ["after", 14, 2, "before", -0.5],
    ["before", 14, 2, "before", 0.5],
    ["both", 14, 2, "before", undefined],
    ["after", 15, 1.5, "before", -0.5],
  ]);
  check(prepare({ ...playback, placement: { offset: 14, scale: -2 } }), [
    ["before", 14, 0, "after", -0.5],
    ["after", 14, 2, "before", -0.5],
    ["both", 14, 2, "before", undefined],
  ]);
  check(prepare({ ...playback, parent: { start: 6, end: 17 } }), [
    ["both", 7, 0.5, "both", 0.5],
    ["both", 17, 1.5, "before", undefined],
    ["after", 18, 1.5, "before", 0],
  ]);
  check(prepare({ ...playback, loop: "none", parent: { start: 8, end: 18 } }), [
    ["both", 9, 0, "after", 0],
    ["before", 10, 0, "after", 0],
    ["after", 10, 0, "after", 0.5],
    ["before", 14, 2, "before", 0.5],
    ["after", 14, 2, "before", 0],
    ["both", 14, 2, "before", undefined],
    ["both", 15, 2, "before", 0],
  ]);
  const point: Playback = { ...playback, parent: { start: 14, end: 14 } };
  check(prepare(point), [
    ["before", 13, 0, "after", 0],
    ["both", 14, 0, "after", 0],
    ["after", 15, 0, "after", 0],
  ]);
  check(prepare({ ...point, pointSide: "before" }), [
    ["after", 15, 2, "before", 0],
    ["before", 13, 2, "before", 0],
  ]);
  check(prepare({ ...point, loop: "mirror" }), [["both", 14, 2, "before", 0]]);
  check(
    prepare({
      ...playback,
      source: { start: 2, end: 2 },
      loop: "none",
    }),
    [
      ["both", 14, 2, "both", 0],
      ["after", 20, 2, "both", 0],
    ],
  );
  check(
    prepare({
      source: { start: 0.15, end: 0.4 },
      placement: { offset: 0.1, scale: 0.2 },
      parent: { start: 0.13, end: 0.18000000000000002 },
      loop: "repeat",
    }),
    [
      ["both", 0.18000000000000002, 0.4, "before", undefined],
      ["both", 0.18, 0.4, "both", 5],
    ],
  );

  check(
    prepare({
      source: { start: -1e308, end: 1e308 },
      placement: { offset: 0, scale: 0.5 },
      parent: { start: -5e307, end: 5e307 },
      loop: "repeat",
    }),
    [
      ["both", 0, 0, "both", 2],
      ["both", 5e307, 1e308, "before", undefined],
    ],
  );

  let sourceReads: number = 0;
  const source: IAutoMovieMotionInterval = {
    get start(): number {
      ++sourceReads;
      return 0;
    },
    get end(): number {
      ++sourceReads;
      return 2;
    },
  };
  const bound: BindSide = prepare({ ...playback, source });
  assert.deepEqual(sourceReads, 2, "source is read once per endpoint");
  check(bound, [
    ["after", 16, 1, "after", 0.5],
    ["before", 14, 2, "before", 0.5],
    ["after", 16, 1, "after", 0.5],
  ]);
  assert.deepEqual(sourceReads, 2, "side binding and state reads use fixed data");

  const contains: (t: number) => boolean =
    AutoMovieEngineMotionSampling.prepareContains(playback.parent);
  const containsPoint: (t: number) => boolean =
    AutoMovieEngineMotionSampling.prepareContains(point.parent);
  assert.ok(contains(10) && !contains(18), "half-open membership");
  assert.ok(!containsPoint(14), "a point owns no interval");
  assert.deepEqual(
    AutoMovieEngineMotionSampling.composeTimePlacement({ offset: 5, scale: -2 }, { offset: 3, scale: 0 }),
    { offset: -1, scale: -0 },
    "outer scale multiplies inner offset, including a collapsed placement",
  );
  for (const [props, type] of [
    [{ ...playback, parent: { start: 18, end: 10 } }, "interval"],
    [{ ...playback, placement: { offset: 10, scale: 0 } }, "scale"],
    [{ ...playback, source: { start: 0, end: 0 } }, "loop"],
    [
      {
        ...playback,
        source: { start: 0, end: 1 },
        placement: { offset: 2 ** 53, scale: 1 },
      },
      "loop",
    ],
  ] as const) {
    const result: ReturnType<
      typeof AutoMovieEngineMotionSampling.preparePlaybackTime
    > = AutoMovieEngineMotionSampling.preparePlaybackTime(props);
    assert.ok(!result.success && result.type === type, `refuse ${type}`);
  }
  checkNativePlayback();
}
type Side = AutoMovieMotionSampleSide;
type Playback = AutoMovieEngineMotionSampling.IPlaybackTime;

type BindSide = AutoMovieEngineMotionSampling.IBindPlaybackSide;

function prepare(props: Playback): BindSide {
  const result: ReturnType<
    typeof AutoMovieEngineMotionSampling.preparePlaybackTime
  > = AutoMovieEngineMotionSampling.preparePlaybackTime(props);
  if (!result.success) throw new Error(result.fix);
  return result.value;
}

function check(
  bound: BindSide,
  requests: readonly [
    side: Side,
    t: number,
    source: number,
    sourceSide: Side,
    rate: number | undefined,
  ][],
): void {
  const before = bound("before");
  const after = bound("after");
  const both = bound("both");
  for (const [side, t, source, sourceSide, rate] of requests) {
    const actual: AutoMovieEngineMotionSampling.IPlaybackSecond = (
      side === "before" ? before : side === "after" ? after : both
    )(t);
    assert.ok(
      nclose(actual.time, source, 1e-12) &&
    actual.side === sourceSide &&
    (rate === undefined
        ? actual.rate === undefined
        : actual.rate !== undefined && nclose(actual.rate, rate, 1e-12)),
      `${side} at ${t} selects ${source}/${sourceSide}/${rate}`,
    );
  }
}

function checkNativePlayback(): void {
  const clip: IAutoMovieClip = {
    id: "clip",
    name: null,
    loop: "repeat",
    duration: 2,
    tracks: [
      {
        channel: { kind: "node", node: "root", path: "translation" },
        interpolation: "linear",
        times: [0, 2],
        values: [0, 0, 0, 2, 0, 0],
      },
    ],
  };
  const motion: IAutoMovieMotion = {
    id: "motion",
    skeleton: "root",
    loop: "repeat",
    duration: 2,
    keyframes: [0, 2].map(
      (time: number): IAutoMovieKeyframe => ({
        time,
        easing: "linear",
        bezier: null,
        expression: null,
        pose: {
          skeleton: "root",
          joints: [],
          root: {
            translation: { x: time, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      }),
    ),
  };
  const single: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip(clip);
  const sequence: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence([clip]);
  const clinical: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSampleMotion
  > = AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
  for (const [t, expected] of [
    [3, 1],
    [2, 0],
    [1.5, 1.5],
  ] as const)
    assert.ok(
      nclose(single.sample(t)[0]!.value[0]!, expected, 1e-12) &&
    nclose(sequence.sample(t)[0]!.value[0]!, expected, 1e-12) &&
    nclose(clinical(t).pose.root!.translation.x, expected, 1e-12),
      `native repeat at ${t}`,
    );
  assert.ok(
    nclose(single.sample(-0.5)[0]!.value[0]!, 1.5, 1e-12) &&
    nclose(clinical(-0.5).pose.root!.translation.x, 1.5, 1e-12),
    "standalone native repeat also wraps negative seconds",
  );
  const zero: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip({ ...clip, duration: 0 });
  assert.deepEqual(zero.sample(3)[0]!.value, [0, 0, 0], "native zero-length repeat is a point");
}
