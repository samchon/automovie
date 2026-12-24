import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitGrowth } from "../../test/engine/fitGrowth";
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

  test("separates unique schedules in linear work and lets each channel choose by its own starts", () => {
    type Candidate = { clip: number; track: { readonly start: number } };
    class CountedCandidates extends Array<Candidate> {
      public reads: number = 0;
      private sorted: boolean = false;

      public constructor(starts: readonly number[]) {
        super();
        const candidates: CountedCandidates = this;
        for (const [clip, start] of starts.entries())
          this.push({
            clip,
            track: {
              get start(): number {
                if (candidates.sorted) candidates.reads += 1;
                return start;
              },
            },
          });
      }

      public override sort(
        compare?: (left: Candidate, right: Candidate) => number,
      ): this {
        super.sort(compare);
        this.sorted = true;
        return this;
      }
    }

    // Schedules that differ at their first start, in their length alone, and at one late start.
    const families: readonly ((channel: number, channels: number) => number[])[] = [
      (channel) => Array.from({ length: 8 }, (_, clip) => channel + clip / 8),
      (channel) => Array.from({ length: channel + 2 }, (_, clip) => clip / 8),
      (channel, channels) =>
        Array.from({ length: 8 }, (_, clip) => clip + (clip === 6 ? channel / channels : 0)),
    ];
    for (const [index, family] of families.entries()) {
      const growth: number = fitGrowth([16, 32, 64].map((channels: number): [number, number] => {
        const starts: number[][] = Array.from({ length: channels }, (_, channel) => family(channel, channels));
        const schedules: CountedCandidates[] = starts.map((list) => new CountedCandidates(list));
        const { select, shared } = prepareClipSequenceSelections(schedules);
        const reads: number = schedules.reduce((sum, schedule) => sum + schedule.reads, 0);
        assert.equal(shared, false);
        for (const [channel, list] of starts.entries())
          for (const t of [-1, ...list, ...list.map((start) => start + 1 / 1024)]) {
            const started: number = list.filter((start) => start <= t).length;
            assert.equal(
              select[channel]!(t, undefined)?.clip,
              started === 0 ? undefined : started - 1,
              `family ${index}, channel ${channel} at ${t}`,
            );
          }
        return [starts.reduce((sum, list) => sum + list.length, 0), reads];
      }));
      assert.ok(growth <= 1 + 1e-9, `family ${index} reads grow as the power ${growth} of the starts`);
    }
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
