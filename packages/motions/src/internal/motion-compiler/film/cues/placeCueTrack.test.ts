import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireMotionValue } from "../../../test/motions/requireMotionValue";
import { readFilmPerformerStart } from "../readFilmPerformerStart";
import { placeCueTrack } from "./placeCueTrack";

type Placed = ReturnType<typeof placeCueTrack>;

test("a track written by hand stays as it is", () => {
  const written: readonly IAutoMovieScheduleCue[] = [{ name: "bell", time: 2 }];
  assert.equal(requireMotionValue(placeCueTrack(written)), written);
});

describe("a beat track", () => {
  test("puts beats a period apart and each downbeat before its beat", () => {
    // 120 a minute is one beat every half second, from second 0 in fours.
    assert.deepEqual(rows({ type: "beats", beats: { bpm: 120, count: 5 } }), [
      ["downbeat", 0], ["beat", 0], ["beat", 0.5], ["beat", 1], ["beat", 1.5],
      ["downbeat", 2], ["beat", 2],
    ]);
    assert.deepEqual(
      rows({ type: "beats", beats: { bpm: 60, count: 3, start: 4, meter: 2 } }),
      [["downbeat", 4], ["beat", 4], ["beat", 5], ["downbeat", 6], ["beat", 6]],
    );
  });

  test("refuses a tempo, count, meter or start that gives no seconds", () => {
    const beats: readonly [string, IAutoMovieMotionHumanCue.IBeats][] = [
      ["bpm", { bpm: 0, count: 4 }],
      ["bpm", { bpm: NaN, count: 4 }],
      ["count", { bpm: 60, count: 0 }],
      ["count", { bpm: 60, count: Infinity }],
      ["meter", { bpm: 60, count: 4, meter: 0 }],
      ["start", { bpm: 60, count: 4, start: NaN }],
    ];
    for (const [axis, value] of beats)
      refused({ type: "beats", beats: value }, axis);
  });
});

describe("a dialogue track", () => {
  test("lies in film order, a line's own order deciding ties", () => {
    assert.deepEqual(
      rows({
        type: "dialogue",
        lines: [
          { start: 2, end: 4, accents: [2, 3.5], phrases: [3.5] },
          { start: 0, end: 3, accents: [1] },
        ],
      }),
      [
        ["lineStart", 0], ["accent", 1], ["lineStart", 2], ["accent", 2],
        ["lineEnd", 3], ["accent", 3.5], ["phraseEnd", 3.5], ["lineEnd", 4],
      ],
    );
  });

  test("refuses a cue outside its line and keeps the lines before it", () => {
    const result: Placed = refused(
      { type: "dialogue", lines: [{ start: 0, end: 1 }, { start: 1, end: 2, accents: [2.5] }] },
      "lines[1].accents[0]",
    );
    assert.deepEqual(result.value, [
      { name: "lineStart", time: 0 },
      { name: "lineEnd", time: 1 },
    ]);
    refused({ type: "dialogue", lines: [{ start: 1, end: 0 }] }, "lines[0].end");
  });

  test("names a line's own instants by its id, so a stress added earlier moves none of them", () => {
    const later: IAutoMovieMotionHumanCue.ILine = {
      id: "L2", start: 3, end: 6, accents: [3.5, 4.5], phrases: [5],
      marks: [{ name: "book", time: 4.5 }],
    };
    const before: readonly [string, number][] = rows({
      type: "dialogue",
      lines: [{ id: "L1", start: 0, end: 2, accents: [1] }, later],
    });
    assert.deepEqual(before, [
      ["lineStart", 0], ["L1/lineStart", 0], ["accent", 1], ["L1/accent", 1],
      ["lineEnd", 2], ["L1/lineEnd", 2],
      ["lineStart", 3], ["L2/lineStart", 3], ["accent", 3.5], ["L2/accent", 3.5],
      ["accent", 4.5], ["L2/accent", 4.5], ["L2/mark/book", 4.5],
      ["phraseEnd", 5], ["L2/phraseEnd", 5], ["lineEnd", 6], ["L2/lineEnd", 6],
    ]);
    // The first line gains a stress: the scene-wide second accent moves to a
    // different word, while L2's own second accent and mark stay put.
    const after: readonly [string, number][] = rows({
      type: "dialogue",
      lines: [{ id: "L1", start: 0, end: 2, accents: [0.5, 1] }, later],
    });
    const nth = (track: readonly [string, number][], name: string, k: number): number | undefined =>
      track.filter(([cue]) => cue === name)[k]?.[1];
    assert.equal(nth(before, "accent", 2), 4.5);
    assert.equal(nth(after, "accent", 2), 3.5);
    assert.equal(nth(after, "L2/accent", 1), 4.5);
    assert.equal(nth(after, "L2/mark/book", 0), 4.5);
    assert.equal(nth(after, "L2/phraseEnd", 0), 5);
  });

  test("refuses a repeated or slashed line id, a mark without an id, a repeated mark and a mark outside its line", () => {
    const cases: readonly [readonly IAutoMovieMotionHumanCue.ILine[], string][] = [
      [[{ id: "L1", start: 0, end: 1 }, { id: "L1", start: 1, end: 2 }], "lines[1].id"],
      [[{ id: "L/1", start: 0, end: 1 }], "lines[0].id"],
      [[{ start: 0, end: 1, marks: [{ name: "m", time: 0.5 }] }], "lines[0].marks[0]"],
      [[{ id: "L1", start: 0, end: 1, marks: [{ name: "m", time: 0.2 }, { name: "m", time: 0.4 }] }], "lines[0].marks[1].name"],
      [[{ id: "L1", start: 0, end: 1, marks: [{ name: "m", time: 1.5 }] }], "lines[0].marks[0].time"],
    ];
    for (const [lines, path] of cases) refused({ type: "dialogue", lines }, path);
  });
});

describe("a command track", () => {
  test("gives each word of execution after its preparatory word", () => {
    assert.deepEqual(
      rows({
        type: "orders",
        orders: [{ word: "halt", time: 5, caution: 1 }, { word: "march", time: 2 }],
      }),
      [["march", 2], ["haltCaution", 4], ["halt", 5]],
    );
  });

  test("refuses a caution over the previous word or before the film", () => {
    const overlapping: Placed = refused({
      type: "orders",
      orders: [{ word: "march", time: 2 }, { word: "halt", time: 3, caution: 1 }],
    }, "orders[1].caution");
    assert.deepEqual(overlapping.value, [{ name: "march", time: 2 }]);
    refused({ type: "orders", orders: [{ word: "halt", time: 1, caution: 2 }] }, "orders[0].caution");
    refused({ type: "orders", orders: [{ word: "halt", time: 1, caution: 0 }] }, "orders[0].caution");
  });
});

describe("a section wave", () => {
  test("reaches a section after its distance at the wave's speed", () => {
    assert.deepEqual(
      rows({ type: "sectionWave", wave: { type: "metres", distances: [0, 10, 10, 40], start: 3, speed: 20 } }),
      [["section", 3], ["section", 3.5], ["section", 3.5], ["section", 5]],
    );
  });

  test("never runs backward", () => {
    refused({ type: "sectionWave", wave: { type: "seconds", times: [1, 3, 2] } },"times[2]");
  });
});

test("published instants keep their labels, in time order, or only the asked ones", () => {
  const source: IAutoMovieMotionHumanCue.IInstants = {
    instants: [{ label: "hoof", time: 2 }, { label: "gait", time: 1 }, { label: "hoof", time: 1 }],
  };
  assert.deepEqual(rows({ type: "instants", source }), [["gait", 1], ["hoof", 1], ["hoof", 2]]);
  assert.deepEqual(rows({ type: "instants", source, names: ["hoof"] }), [["hoof", 1], ["hoof", 2]]);
});

describe("one person's strokes among many", () => {
  test("fall on the shared rhythm for everyone when all join", () => {
    for (const key of ["a", "b", "c"])
      assert.deepEqual(
        rows(pulse(key, 1)),
        [0, 1, 2, 3, 4, 5].map((i: number) => ["beat", 1 + i / 2]),
      );
  });

  test("keep an own rate when nobody joins, from the start unless staggered", () => {
    for (const key of ["a", "b", "c", "d"]) {
      const times: number[] = seconds(pulse(key, 0));
      assert.equal(times[0], 1);
      const period: number = times[1]! - times[0]!;
      assert.ok(period >= 1 / 5 - 1e-12 && period <= 1 / 3 + 1e-12);
      const late: number[] = seconds({ ...pulse(key, 0), staggered: true });
      // Staggered, the person strokes at the same rate, less than one period late.
      assert.ok(late[0]! >= 1 && late[0]! - 1 < period);
      assert.ok(Math.abs(late[1]! - late[0]! - period) < 1e-12);
      for (const time of [...times, ...late]) assert.ok(time < 4);
    }
  });

  test("are either the whole shared rhythm or the whole own one", () => {
    const joined: Set<boolean> = new Set();
    for (let i: number = 0; i < 32; ++i) {
      const times: string = JSON.stringify(seconds(pulse(`p${i}`, 0.5)));
      const shared: boolean = times === JSON.stringify(seconds(pulse(`p${i}`, 1)));
      const own: boolean = times === JSON.stringify(seconds(pulse(`p${i}`, 0)));
      assert.notEqual(shared, own);
      joined.add(shared);
    }
    assert.equal(joined.size, 2);
  });

  test("are refused for a chance that is none and for an end not after the start", () => {
    refused(pulse("a", 1.5), "shared.chance");
    refused({ ...pulse("a", 0.5), end: 1 }, "end");
  });
});

describe("a front passing over a seat", () => {
  const front: IAutoMovieMotionHumanCueTrack.IPassing = {
    type: "passing",
    at: { x: 7, y: 3, z: 22 },
    from: { x: 1, y: 0, z: 10 },
    direction: { x: 0, y: 0, z: 1 },
    time: 9,
    speed: 12,
    width: 9,
  };

  test("lifts it after the distance ahead and lowers it when the width has passed", () => {
    // 12 m ahead at 12 m/s is one second; 9 m of width pass in 0.75 s.
    assert.deepEqual(rows(front), [["rise", 10], ["peak", 10.375], ["down", 10.75]]);
    assert.deepEqual(
      rows({ ...front, speed: 6, width: 3 }),
      [["rise", 11], ["peak", 11.25], ["down", 11.5]],
    );
  });

  test("lifts a seat at or behind the start at once", () => {
    for (const z of [10, 7])
      assert.equal(seconds({ ...front, at: { x: 3, y: 1, z } })[0], 9);
  });

  test("is refused without a positive speed and width", () => {
    for (const value of [0, -1, NaN]) {
      refused({ ...front, speed: value }, "speed");
      refused({ ...front, width: value }, "width");
    }
  });

  test("reads a cast performer's start, and refuses one the film does not cast", () => {
    const formation: IAutoMovieMotionHumanFormation = {
      blocks: [{
        layout: { kind: "line", ranks: 1, files: 1, spacing: { lateral: 1, depth: 1 } },
        count: 1,
      }],
      frame: { kind: "fixed", at: { x: 7, y: 0, z: 22 }, heading: 0 },
    };
    const start = readFilmPerformerStart([
      { subject: "fan", at: { x: 7, y: 0, z: 22 }, yaw: 0 } as IAutoMovieMotionHumanPerformance.IInput["performers"][number],
      {
        subject: "stationed",
        station: { formation, slot: 0 },
      } as IAutoMovieMotionHumanPerformance.IInput["performers"][number],
    ]);
    assert.deepEqual(
      requireMotionValue(
        placeCueTrack({ ...front, at: { type: "root", entity: "stationed" } }, start),
      ).map(({ time }) => time),
      [10, 10.375, 10.75],
    );
    const seated: IAutoMovieMotionHumanCueTrack.IPassing = {
      ...front,
      at: { type: "root", entity: "fan" },
    };
    assert.deepEqual(
      requireMotionValue(placeCueTrack(seated, start)).map(({ time }) => time),
      [10, 10.375, 10.75],
    );
    const unknown: Placed = placeCueTrack({ ...seated, at: { type: "root", entity: "nobody" } }, start);
    assert.ok(!unknown.success);
    assert.equal(unknown.errors[0]?.kind, "participant");
    assert.equal(unknown.errors[0]?.axis, "at.entity");
    const uncast: Placed = placeCueTrack(seated);
    assert.ok(!uncast.success);
    assert.equal(uncast.errors[0]?.axis, "at");
  });
});

function pulse(
  key: string,
  chance: number,
): IAutoMovieMotionHumanCueTrack.IPulse {
  return {
    type: "pulse",
    start: 1,
    end: 4,
    seed: "hall",
    key,
    own: { minimum: 3, maximum: 5 },
    staggered: false,
    shared: { rate: 2, chance },
  };
}

function rows(track: IAutoMovieMotionHumanCueTrack): [string, number][] {
  return requireMotionValue(placeCueTrack(track)).map(
    ({ name, time }: IAutoMovieScheduleCue): [string, number] => [name, time],
  );
}

function seconds(track: IAutoMovieMotionHumanCueTrack): number[] {
  return rows(track).map(([, time]: [string, number]): number => time);
}

function refused(
  track: IAutoMovieMotionHumanCueTrack,
  axis: string,
): Placed {
  const result: Placed = placeCueTrack(track);
  assert.ok(!result.success);
  assert.equal(result.errors[0]?.axis, axis);
  return result;
}
