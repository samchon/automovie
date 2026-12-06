import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleClip } from "./prepareSampleClip";
import { prepareSampleClipSequence } from "./prepareSampleClipSequence";
import { prepareClipSequenceSelections } from "./prepareClipSequenceSelections";

describe("clip sequence authority", () => {
  test("shares one upper bound across equal schedules and reads different schedules independently", () => {
    const starts: readonly number[] = [0, 0.25, 0.5, 1, 1, 2, 3, 3.5];
    const different: readonly number[] = [0, 0.5, 0.75, 1.25, 1.5, 2.25, 3, 3.5];
    const isOther = (channel: number): boolean => channel % 5 === 0;
    const reads: number[] = Array.from({ length: 20 }, (): number => 0);
    const schedules = reads.map((_, channel) =>
      isOther(channel) ? different : starts,
    );
    const candidates = schedules.map(
      (times, channel) =>
        times.map((time, clip) => ({
          clip,
          channel,
          track: {
            get start(): number {
              reads[channel]! += 1;
              return channel === 1 && time === 0 ? -0 : time;
            },
          },
        })),
    );
    const { select, shared } = prepareClipSequenceSelections(candidates);

    for (const [t, matchingWinner, otherWinner] of [
      [1, 4, 2],
      [3.5, 7, 7],
      [-1, undefined, undefined],
      [0, 0, 0],
      [1, 4, 2],
    ] as const) {
      reads.fill(0);
      const ordinals: number[] | undefined = shared ? [] : undefined;
      const winners = select.map((choose) => choose(t, ordinals));
      assert.deepEqual(
        winners.map((winner) =>
          winner === undefined ? undefined : [winner.channel, winner.clip],
        ),
        candidates.map((_, channel) => {
          const expected = isOther(channel) ? otherWinner : matchingWinner;
          return expected === undefined ? undefined : [channel, expected];
        }),
      );
      // One upper bound over eight keys reads at most four starts.
      const same: number = reads.reduce(
        (sum, count, channel) => (isOther(channel) ? sum : sum + count),
        0,
      );
      const separate: number = reads.reduce(
        (sum, count, channel) => (isOther(channel) ? sum + count : sum),
        0,
      );
      assert.ok(same > 0 && same <= 4, `shared schedules read ${same} starts`);
      assert.ok(separate > 0 && separate <= 4);
    }
  });

  test("checks only distinguishing starts once unique schedules have been separated", () => {
    type Candidate = { clip: number; track: { readonly start: number } };
    class CountedCandidates extends Array<Candidate> {
      public readonly reads: number[] = [];
      private sorted: boolean = false;

      public constructor(starts: readonly number[]) {
        super();
        const candidates: CountedCandidates = this;
        for (const [clip, start] of starts.entries()) {
          this.reads.push(0);
          this.push({
            clip,
            track: {
              get start(): number {
                if (candidates.sorted) candidates.reads[clip]! += 1;
                return start;
              },
            },
          });
        }
      }

      public override sort(
        compare?: (left: Candidate, right: Candidate) => number,
      ): this {
        super.sort(compare);
        this.sorted = true;
        return this;
      }
    }

    for (const sameLength of [true, false]) {
      const schedules: CountedCandidates[] = Array.from(
        { length: 16 },
        (_, channel) =>
          new CountedCandidates(
            Array.from(
              { length: sameLength ? 8 : channel + 2 },
              (_, clip) => (sameLength ? channel : 0) + clip / 8,
            ),
          ),
      );
      const { shared } = prepareClipSequenceSelections(schedules);
      assert.equal(shared, false);
      for (const schedule of schedules)
        assert.deepEqual(
          schedule.reads,
          schedule.reads.map((_, index) => (index === 0 ? 1 : 0)),
        );
    }

    const overlaps: CountedCandidates[] = Array.from(
      { length: 16 },
      (_, channel) =>
        new CountedCandidates(
          Array.from(
            { length: 8 },
            (_, clip) => clip + (clip === 6 ? channel / 32 : 0),
          ),
        ),
    );
    assert.equal(prepareClipSequenceSelections(overlaps).shared, false);
    // The second schedule establishes a split at index six. Each later
    // schedule needs only the first key and the split key to find its branch.
    for (const schedule of overlaps.slice(2))
      assert.deepEqual(schedule.reads, [1, 0, 0, 0, 0, 0, 1, 0]);
  });

  test("reads clips on equal key times like their own samplers at equal and different folded times (#4697)", () => {
    const times: number[] = [0, 1, 2, 3];
    const clips: IAutoMovieClip[] = [
      clip("a", 3, "none", [
        slide("a", times, [0, 0, 0, 10, 0, 0, 20, 0, 0, 30, 0, 0]),
        slide("b", [0, 0.5, 3], [1, 0, 0, 2, 0, 0, 3, 0, 0]),
      ]),
      clip("c", 3, "repeat", [
        slide("c", times, [100, 0, 0, 110, 0, 0, 120, 0, 0, 130, 0, 0]),
      ]),
    ];
    const read = prepareSampleClipSequence(clips);
    const own = clips.map(prepareSampleClip);
    // Both clips fold 1.5, 1 and 0 alike; 4.25 and 7.5 clamp one clip and
    // wrap the other on the same sequence clock.
    for (const t of [1.5, 1, 4.25, 1.5, 0, 3, 7.5, -0])
      assert.deepEqual(
        read.sample(t).map((channel) => channel?.value),
        [...own[0]!.sample(t), ...own[1]!.sample(t)].map(({ value }) => value),
      );
  });

  test("uses each channel's winning clip clock and isolates nested samples", () => {
    let nested: (number | undefined)[] | undefined;
    let onSlice: (() => void) | undefined;
    class ReentrantValues extends Array<number> {
      public override slice(start?: number, end?: number): number[] {
        onSlice?.();
        return super.slice(start, end);
      }
    }
    const aLate = new ReentrantValues();
    aLate.push(100, 0, 0, 110, 0, 0, 120, 0, 0);
    const read = prepareSampleClipSequence([
      clip("a-base", 3, "none", [slide("a", [0], [-0, 0, 0]), slide("c", [0.25], [20, 0, 0])]),
      clip("b-base", 3, "none", [slide("b", [-0], [1, 0, 0]), slide("d", [0.5], [60, 0, 0])]),
      clip("a-overwritten", 3, "none", [slide("a", [1], [30, 0, 0]), slide("c", [2.25], [70, 0, 0])]),
      clip("b-overwritten", 3, "none", [slide("b", [1], [40, 0, 0])]),
      clip("a-later", 3, "none", [slide("a", [1, 1.5, 2], aLate)]),
      clip("b-later", 2, "repeat", [slide("b", [1, 1.75], [200, 0, 0, 220, 0, 0])]),
    ]);
    const valuesAt = (t: number): (number | undefined)[] =>
      read.sample(t).map((channel) => channel?.value[0]);
    assert.deepEqual(read.keys, ["node:a:translation", "node:c:translation", "node:b:translation", "node:d:translation"]);

    for (const [t, expected] of [
      [2.25, [120, 70, 200, 60]],
      [1, [100, 20, 200, 60]],
      [Number.NaN, [undefined, undefined, undefined, undefined]],
      [-0, [-0, undefined, 1, undefined]],
      [2, [120, 20, 200, 60]],
      [-0.25, [undefined, undefined, undefined, undefined]],
      [0.75, [-0, 20, 1, 60]],
    ] as const)
      assert.deepEqual(valuesAt(t), expected);

    onSlice = (): void => {
      onSlice = undefined;
      nested = valuesAt(0);
    };
    assert.deepEqual(valuesAt(1.9), [110, 20, 220, 60]);
    assert.deepEqual(nested, [-0, undefined, 1, undefined]);
    assert.deepEqual(valuesAt(1.9), [110, 20, 220, 60]);
  });
});

function slide(node: string, times: number[], values: number[]): IAutoMovieTrack {
  return { channel: { kind: "node", node, path: "translation" }, interpolation: "step", times, values };
}

function clip(
  id: string,
  duration: number,
  loop: IAutoMovieClip["loop"],
  tracks: IAutoMovieTrack[],
): IAutoMovieClip {
  return { id, duration, name: null, tracks, loop };
}
