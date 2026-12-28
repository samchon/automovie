import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";

const edge = (statement: string, side: "begin" | "end"): IAutoMovieInstantReference => ({
  type: "edge",
  statement,
  side,
});

const aim = { type: "frame", frame: onBody("box"), in: TRIAL_WORLD } as const;

describe("findMoment edge memoization", (): void => {
  test("resolves a doubled between-chain in linear visits at n=6 and n=12", (): void => {
    const run = (depth: number, reversed: boolean): { readonly visits: number; readonly seconds: readonly number[] } => {
      let visits: number = 0;
      const rootWhen: IAutoMovieStagingGoal["when"] = {
        type: "interval",
        from: atMoment("half"),
        to: atMoment("end"),
      };
      const root: IAutoMovieStagingGoal = {
        type: "goal",
        id: "d0",
        get when(): IAutoMovieStagingGoal["when"] {
          ++visits;
          return rootWhen;
        },
        aim,
      };
      const chain: IAutoMovieStagingStatement[] = [root];
      for (let i: number = 1; i <= depth; ++i) {
        const prev: string = `d${i - 1}`;
        chain.push({
          type: "goal",
          id: `d${i}`,
          when: {
            type: "interval",
            from: {
              type: "between",
              from: edge(prev, "begin"),
              to: edge(prev, "begin"),
              share: 0.5,
            },
            to: atMoment("end"),
          },
          aim,
        });
      }
      const ordered: readonly IAutoMovieStagingStatement[] = reversed
        ? [...chain].reverse()
        : chain;
      const seconds: number[] = [];
      withTimed(createDrive(ordered), ({ staging, schedule }) => {
        for (let i: number = 0; i <= depth; ++i) {
          const found = staging.statements.find(({ statement }) => statement.id === `d${i}`)!;
          seconds.push(schedule.seconds[found.from]!);
        }
      });
      return { visits, seconds };
    };

    for (const depth of [6, 12] as const) {
      const forward = run(depth, false);
      const reversed = run(depth, true);
      assert.ok(
        forward.visits <= 6,
        `expected linear root visits at depth ${depth} (forward), got ${forward.visits}`,
      );
      assert.ok(
        reversed.visits <= 6,
        `expected linear root visits at depth ${depth} (reversed), got ${reversed.visits}`,
      );
      assert.equal(forward.seconds.length, depth + 1);
      assert.equal(reversed.seconds.length, depth + 1);
      for (let i: number = 0; i <= depth; ++i) {
        near(forward.seconds[i]!, 2, 1e-12, `forward d${i}`);
        near(reversed.seconds[i]!, 2, 1e-12, `reversed d${i}`);
      }
    }
  });

  test("preserves cycle witness provenance and invalid endpoint findings", (): void => {
    const cyclic = refuseStaged(readStaged(createDrive([
      {
        type: "goal",
        id: "loopA",
        when: { type: "interval", from: edge("loopB", "begin"), to: atMoment("end") },
        aim,
      },
      {
        type: "goal",
        id: "loopB",
        when: { type: "interval", from: edge("loopA", "begin"), to: atMoment("end") },
        aim,
      },
    ])));
    const cycleFinding = cyclic.find(({ kind }) => kind === "cycle");
    assert.ok(cycleFinding !== undefined, "expected cycle finding");
    assert.ok(cycleFinding.reason.includes('"loopA"') && cycleFinding.reason.includes('"loopB"'));

    const invalid = refuseStaged(readStaged(createDrive([
      {
        type: "goal",
        id: "broken",
        when: { type: "interval", from: atMoment("does-not-exist"), to: atMoment("end") },
        aim,
      },
      {
        type: "goal",
        id: "afterBroken",
        when: {
          type: "interval",
          from: {
            type: "between",
            from: edge("broken", "begin"),
            to: edge("broken", "begin"),
            share: 0.5,
          },
          to: atMoment("end"),
        },
        aim,
      },
    ])));
    assert.ok(invalid.some(({ kind, value }) => kind === "reference" && value === "does-not-exist"));
    // Unrelated valid chain still resolves cleanly.
    const valid = acceptStaged(readStaged(createDrive([
      { type: "goal", id: "ok", when: { type: "interval", from: atMoment("half"), to: atMoment("end") }, aim },
    ])));
    assert.ok(valid.statements.some(({ statement }) => statement.id === "ok"));
  });
});
