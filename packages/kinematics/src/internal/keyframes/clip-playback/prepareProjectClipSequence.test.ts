import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { prepareProjectClipSequence } from "./prepareProjectClipSequence";

type IPreparedClipSequence = AutoMovieGeometryKeyframesOperations.IPreparedClipSequence;
type IPreparedTrack = AutoMovieGeometryKeyframesOperations.IPreparedTrack;
const prepareClipSequence = AutoMovieGeometryKeyframesOperations.prepareClipSequence;
const prepareSampleClipSequence = AutoMovieGeometryKeyframesOperations.prepareSampleClipSequence;

const PATHS = ["translation", "rotation", "scale"] as const;
const TIMES: readonly (readonly number[])[] = [
  [0, 0.5, 1.25, 2, 3],
  [0, 1, 2, 3],
  [0.25, 0.75, 1.5, 2.5, 3],
];

function track(
  node: string,
  path: (typeof PATHS)[number],
  times: readonly number[],
  shift: number,
): IAutoMovieTrack {
  const width: number = path === "rotation" ? 4 : 3;
  return {
    channel: { kind: "node", node, path },
    interpolation: path === "rotation" ? "step" : "linear",
    times: times.map((time: number): number => time + shift),
    values: times.flatMap((_: number, key: number): number[] =>
      Array.from(
        { length: width },
        (__: unknown, c: number): number =>
          path === "rotation" ? (c === 3 ? 1 : 0) : node.length * 10 + key + c / 4 + shift,
      ),
    ),
  };
}

/** 24 props with three TRS tracks each, then a later clip retiming 4 props. */
function clips(): IAutoMovieClip[] {
  const props: string[] = Array.from({ length: 24 }, (_, i: number): string => "prop" + i);
  return [
    {
      id: "props",
      name: null,
      duration: 3,
      loop: "repeat",
      tracks: props.flatMap((node: string, i: number): IAutoMovieTrack[] =>
        PATHS.map((path, p: number): IAutoMovieTrack =>
          track(node, path, TIMES[(i + p) % TIMES.length]!, 0),
        ),
      ),
    },
    {
      id: "retime",
      name: null,
      duration: 4,
      loop: "none",
      tracks: props
        .slice(0, 4)
        .map((node: string): IAutoMovieTrack => track(node, "translation", [0, 1, 2, 3], 1)),
    },
  ];
}

/** Count every track read and clock search of a prepared sequence. */
function counted(sequence: IPreparedClipSequence): { tracks: number; clocks: number } {
  const count = { tracks: 0, clocks: 0 };
  for (const clip of sequence.clips) {
    clip.tracks.forEach((prepared: IPreparedTrack): void => {
      const read: IPreparedTrack["read"] = prepared.read;
      prepared.read = (time: number, segment: number): number[] => {
        ++count.tracks;
        return read(time, segment);
      };
    });
    clip.clocks.forEach((search: (time: number) => number, index: number): void => {
      clip.clocks[index] = (time: number): number => {
        ++count.clocks;
        return search(time);
      };
    });
  }
  return count;
}

describe("prepareProjectClipSequence", () => {
  test("reads only the requested channels' tracks and clocks", () => {
    const sequence: IPreparedClipSequence = prepareClipSequence(clips());
    const count = counted(sequence);
    const places: number[] = ["prop5", "prop6", "prop7"].map((node: string): number =>
      sequence.keys.indexOf(`node:${node}:translation`),
    );
    const project = prepareProjectClipSequence(sequence, places);
    project(1.6);
    // Three of 72 started tracks, on the three distinct clocks they use. The
    // full-frame sample reads every track and searches every clock.
    assert.deepEqual(count, { tracks: 3, clocks: 3 });
  });

  test("agrees with the full sample across ties, future tracks, loop seams and shuffled reads", () => {
    const sequence: IPreparedClipSequence = prepareClipSequence(clips());
    const sample = prepareSampleClipSequence(clips());
    assert.deepEqual(sequence.keys, sample.keys);
    // prop0's scale starts at 0.25 s, so it is undefined before then.
    const places: number[] = [3, 0, 70, 9, 0, 41, 2];
    const project = prepareProjectClipSequence(sequence, places);
    assert.equal(project(0)[6], undefined);
    const seconds: number[] = [2.5, -0.5, 0, 0.75, 1, 3, 2.999, 6.2, -0, 1.25, 4.5];
    for (const t of [...seconds, ...seconds.slice().reverse()])
      assert.deepEqual(
        project(t),
        places.map((place: number) => sample.sample(t)[place]?.value),
        `t = ${t}`,
      );
    // The later clip takes prop0's translation from its start at 1 s.
    assert.deepEqual(project(0.5)[1], sample.sample(0.5)[0]!.value);
    assert.deepEqual(project(1)[1], [1, 0, 0].map((_, c: number): number => 50 + c / 4 + 1));
  });

  test("returns fresh values and refuses a place outside the channels", () => {
    const sequence: IPreparedClipSequence = prepareClipSequence(clips());
    const project = prepareProjectClipSequence(sequence, [0]);
    const first: number[] = project(1)[0]!;
    first[0] = -1;
    assert.notEqual(project(1)[0]![0], -1);
    for (const place of [-1, sequence.keys.length, 0.5])
      assert.throws(
        () => prepareProjectClipSequence(sequence, [place]),
        new RegExp(`place ${place} is outside its ${sequence.keys.length} channels`),
      );
  });

  test("admits the whole sequence before any projection", () => {
    const sequence: IAutoMovieClip[] = clips();
    sequence[1]!.tracks.push({
      channel: { kind: "node", node: "late", path: "translation" },
      interpolation: "linear",
      times: [0, 1],
      values: [0, 0, 0],
    });
    let refused: unknown;
    try {
      prepareSampleClipSequence(sequence);
    } catch (error) {
      refused = error;
    }
    assert.ok(refused instanceof Error);
    assert.throws(() => prepareClipSequence(sequence), {
      message: (refused as Error).message,
    });
  });
});
