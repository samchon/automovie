import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareClipSequenceSelections } from "./prepareClipSequenceSelections";

describe("prepareClipSequenceSelections", () => {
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

  test("selects the latest started candidate of a single or empty channel", () => {
    const { select, shared } = prepareClipSequenceSelections([
      [],
      [{ clip: 3, track: { start: 2 } }],
      [{ clip: 1, track: { start: 1 } }, { clip: 0, track: { start: 1 } }],
    ]);
    assert.equal(shared, false);
    assert.deepEqual([0, 1, 2].map((channel) => select[channel]!(1.5, undefined)?.clip), [
      undefined, undefined, 1,
    ]);
    // Equal starts order by clip, so the later clip wins at its start.
    assert.equal(select[1]!(2, undefined)?.clip, 3);
    assert.equal(select[2]!(0.5, undefined), undefined);
  });
});
