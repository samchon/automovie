import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieHostCandidateRate } from "../../candidate/IAutoMovieHostCandidateRate";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { rateCandidates } from "./rateCandidates";

const OPENED: string = "2026-04-01T00:00:00.000Z";
const REVIEWED: string = "2026-04-01T03:00:00.000Z";

describe("rateCandidates", () => {
  test("separates groups by production and by whatever commissions occur", () => {
    const records: IAutoMovieHostCandidateRecord[] = [
      makeRecord("assisted", {
        production: "assisted",
        requests: ["correction"],
      }),
      makeRecord("film", { commission: "direct-film", pending: true }),
      makeRecord("independent", {}),
      makeRecord("mix", { commission: "sound-mix" }),
    ];
    const actual: IAutoMovieHostCandidateRate[] = rateCandidates(records);
    const expected: readonly [
      IAutoMovieHostCandidateRecord.Production,
      IAutoMovieHostCandidateRecord.Commission,
      number | null,
    ][] = [
      ["independent", "direct-film", null],
      ["independent", "motion-hint", 0],
      ["independent", "sound-mix", 0],
      ["assisted", "motion-hint", 1],
    ];
    assert.equal(actual.length, expected.length);
    for (const [index, [production, commission, rate]] of expected.entries()) {
      const result: IAutoMovieHostCandidateRate = actual[index]!;
      assert.deepEqual(
        [result.production, result.commission],
        [production, commission],
      );
      assert.equal(result.records, 1);
      assert.equal(result.correctionRate, rate);
    }
  });

  test("returns no group for an empty ledger", () => {
    assert.deepEqual(rateCandidates([]), []);
  });

  test("counts only decided candidates in the rate and keeps all requests and costs", () => {
    const sample: IAutoMovieHostCandidateRecord[] = [
      makeRecord("accepted", { cost: { amount: 10, unit: "USD" } }),
      makeRecord("corrected", {
        delaySeconds: 7200,
        cost: { amount: 5, unit: "USD" },
        requests: ["correction", "correction", "revision"],
      }),
      makeRecord("revised", { delaySeconds: 1800, requests: ["revision"] }),
      makeRecord("pending", { requests: ["correction"], pending: true }),
      makeRecord("absent", { delaySeconds: null }),
      makeRecord("accepted-tokens", { cost: { amount: 2000, unit: "tokens" } }),
    ];
    const [result]: IAutoMovieHostCandidateRate[] = rateCandidates(sample);
    assert.ok(result !== undefined);
    const { correctionRate, ...totals }: IAutoMovieHostCandidateRate = result;
    // Elapsed: 3600 + 7200 + 1800 + 3600 (pending) + 3600 = 19800 s; the
    // absent candidate adds nothing. Decided: corrected, revised, 2 accepted.
    const expected: Omit<IAutoMovieHostCandidateRate, "correctionRate"> = {
      production: "independent",
      commission: "motion-hint",
      records: 6,
      outcomes: {
        "no-candidate": 1,
        pending: 1,
        corrected: 1,
        revised: 1,
        accepted: 2,
      },
      requests: { correction: 3, revision: 2 },
      elapsedSeconds: 19_800,
      cost: { USD: 15, tokens: 2000 },
      unpricedCandidates: 2,
    };
    assert.deepEqual(totals, expected);
    assert.equal(correctionRate, 1 / 4);
  });

  test("sums literal cost units without consulting the object prototype", () => {
    const records: IAutoMovieHostCandidateRecord[] = [
      makeRecord("first", { cost: { amount: 2, unit: "constructor" } }),
      makeRecord("second", { cost: { amount: 3, unit: "constructor" } }),
      makeRecord("third", { cost: { amount: 4, unit: "__proto__" } }),
    ];
    const [forward]: IAutoMovieHostCandidateRate[] = rateCandidates(records);
    const [reverse]: IAutoMovieHostCandidateRate[] = rateCandidates(
      [...records].reverse(),
    );
    assert.ok(forward && reverse);
    const expected: IAutoMovieHostCandidateRate["cost"] = {
      constructor: 5,
      ["__proto__"]: 4,
    };
    assert.deepEqual(forward.cost, expected);
    assert.deepEqual(reverse.cost, forward.cost);
    forward.cost["USD"] = 10;
    assert.equal(Object.hasOwn(reverse.cost, "USD"), false);
  });
});

interface ICandidateFixture {
  production?: IAutoMovieHostCandidateRecord.Production;
  commission?: IAutoMovieHostCandidateRecord.Commission;
  delaySeconds?: number | null;
  requests?: readonly IAutoMovieHostCandidateRecord.RequestType[];
  pending?: boolean;
  cost?: IAutoMovieHostCandidateRecord.ICost;
}

function makeRecord(
  output: string,
  fixture: ICandidateFixture,
): IAutoMovieHostCandidateRecord {
  const delay: number | null =
    fixture.delaySeconds === undefined ? 3600 : fixture.delaySeconds;
  const presentedAt: string = new Date(
    Date.parse(OPENED) + (delay ?? 0) * 1000,
  ).toISOString();
  return {
    output,
    production: fixture.production ?? "independent",
    commission: fixture.commission ?? "motion-hint",
    openedAt: OPENED,
    candidate:
      delay === null
        ? null
        : {
            subject: output,
            file: "media/automovie/" + output + "/videos/film.mp4",
            sha256: "f".repeat(64),
            revision: null,
            presentedAt,
            observed: { mode: "playback", scope: "whole cut at 1x" },
            decision: "Approved for the user",
            unresolved: [],
            cost: fixture.cost ?? null,
          },
    requests: (fixture.requests ?? []).map(
      (
        type: IAutoMovieHostCandidateRecord.RequestType,
      ): IAutoMovieHostCandidateRecord.IRequest => ({
        type,
        note: type + " at " + presentedAt,
        at: presentedAt,
        mark: null,
      }),
    ),
    reviewedAt: delay === null || fixture.pending === true ? null : REVIEWED,
  };
}

test("Group candidate records once and avoid signing ineligible changes", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const rows = Array.from({ length: count }, (_, i): IAutoMovieHostCandidateRecord => ({
      output: "take-" + i, openedAt: "2026-03-01T09:00:00Z",
      get production() { ++reads; return "independent" as const; },
      commission: String(count - i), candidate: null, requests: [], reviewedAt: null,
    }));
    const result = rateCandidates([...rows, rows[0]!]);
    const order = count === 8
      ? ["1", "2", "3", "4", "5", "6", "7", "8"]
      : ["1", "10", "11", "12", "13", "14", "15", "16", "2", "3", "4", "5", "6", "7", "8", "9"];
    assert.deepEqual(result.map((row) => row.commission), order);
    assert.equal(result.find((row) => row.commission === String(count))!.records, 2);
    assert.equal(reads, count + 1);
  }
});
