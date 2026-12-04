import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IAutoMovieCliCandidateChange } from "../../candidate/IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRate } from "../../candidate/IAutoMovieCliCandidateRate";
import type { IAutoMovieCliCandidateRecord } from "../../candidate/IAutoMovieCliCandidateRecord";
import { rateCandidates } from "./rateCandidates";
import { readCandidateOutcome } from "./readCandidateOutcome";
import { updateCandidateRecord } from "./updateCandidateRecord";

const OUTPUT: string = "harbor--s01";
const OPENED: string = "2026-04-01T00:00:00.000Z";
const PRESENTED: string = "2026-04-01T01:00:00.000Z";
const REQUESTED: string = "2026-04-01T02:00:00.000Z";
const REVIEWED: string = "2026-04-01T03:00:00.000Z";

const intake: IAutoMovieCliCandidateChange = {
  type: "open",
  commission: "motion-hint",
  production: "independent",
  at: OPENED,
};

describe("updateCandidateRecord", () => {
  test("keeps earlier records unchanged while appending ordered review requests", () => {
    const opened: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, null, intake,
    );
    const candidate: IAutoMovieCliCandidateRecord.ICandidate =
      makeCandidate(OUTPUT, PRESENTED);
    const presented: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, opened, { type: "present", candidate },
    );
    const revision: IAutoMovieCliCandidateRecord.IRequest =
      makeRequest("revision", PRESENTED);
    const correction: IAutoMovieCliCandidateRecord.IRequest =
      makeRequest("correction", REQUESTED);
    const revised: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, presented, { type: "request", request: revision },
    );
    const corrected: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, revised, { type: "request", request: correction },
    );
    const closed: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, corrected, { type: "complete", at: REVIEWED },
    );

    assert.deepEqual(closed, {
      output: OUTPUT,
      commission: "motion-hint",
      production: "independent",
      openedAt: OPENED,
      candidate,
      requests: [revision, correction],
      reviewedAt: REVIEWED,
    });
    assert.equal(opened.candidate, null);
    assert.deepEqual(presented.requests, []);
    assert.equal(presented.reviewedAt, null);
    assert.deepEqual(revised.requests, [revision]);
    assert.equal(corrected.reviewedAt, null);
  });

  test("refuses repeated, missing and out-of-order review steps", () => {
    const opened: IAutoMovieCliCandidateRecord = makeRecord(OUTPUT, {
      delaySeconds: null,
    });
    const presented: IAutoMovieCliCandidateRecord = makeRecord(OUTPUT, {
      pending: true,
    });
    const requested: IAutoMovieCliCandidateRecord = {
      ...presented,
      requests: [makeRequest("correction", REQUESTED)],
    };
    const closed: IAutoMovieCliCandidateRecord = {
      ...requested,
      reviewedAt: REVIEWED,
    };
    const request: IAutoMovieCliCandidateChange = {
      type: "request",
      request: makeRequest("correction", REQUESTED),
    };
    const cases: readonly [
      IAutoMovieCliCandidateRecord | null,
      IAutoMovieCliCandidateChange,
      RegExp,
    ][] = [
      [opened, intake, /already open/u],
      [null, request, /at intake first/u],
      [
        presented,
        { type: "present", candidate: makeCandidate(OUTPUT, REQUESTED) },
        /first candidate .* is already recorded/u,
      ],
      [opened, request, /Present the first candidate/u],
      [closed, request, /review .* has already ended/u],
      [
        opened,
        {
          type: "present",
          candidate: makeCandidate(OUTPUT, "2026-03-31T23:59:59.999Z"),
        },
        /precedes intake/u,
      ],
      [
        requested,
        { type: "complete", at: "2026-04-01T01:59:59.999Z" },
        /precedes the previous step/u,
      ],
    ];
    for (const [record, change, reason] of cases)
      assert.throws(
        () => updateCandidateRecord(OUTPUT, record, change),
        reason,
      );
  });
});

test("rates sum literal cost units without consulting the object prototype", () => {
  const records: IAutoMovieCliCandidateRecord[] = [
    makeRecord("first", { cost: { amount: 2, unit: "constructor" } }),
    makeRecord("second", { cost: { amount: 3, unit: "constructor" } }),
    makeRecord("third", { cost: { amount: 4, unit: "__proto__" } }),
  ];
  const [forward]: IAutoMovieCliCandidateRate[] = rateCandidates(records);
  const [reverse]: IAutoMovieCliCandidateRate[] = rateCandidates(
    [...records].reverse(),
  );
  assert.ok(forward && reverse);
  const expected: IAutoMovieCliCandidateRate["cost"] = {
    constructor: 5,
    ["__proto__"]: 4,
  };
  assert.deepEqual(forward.cost, expected);
  assert.deepEqual(reverse.cost, forward.cost);
  forward.cost["USD"] = 10;
  assert.equal(Object.hasOwn(reverse.cost, "USD"), false);
});

test("readCandidateOutcome distinguishes the five review states", () => {
  const cases: readonly [
    ICandidateFixture,
    IAutoMovieCliCandidateRecord.Outcome,
  ][] = [
    [{ delaySeconds: null }, "no-candidate"],
    [{ pending: true, requests: ["correction"] }, "pending"],
    [{ requests: ["correction", "revision"] }, "corrected"],
    [{ requests: ["revision"] }, "revised"],
    [{}, "accepted"],
  ];
  for (const [fixture, expected] of cases)
    assert.equal(
      readCandidateOutcome(makeRecord(OUTPUT, fixture)),
      expected,
    );
});

describe("rateCandidates", () => {
  test("separates production and commission groups in their declared order", () => {
    const records: IAutoMovieCliCandidateRecord[] = [
      makeRecord("assisted", { production: "assisted", requests: ["correction"] }),
      makeRecord("film", { commission: "direct-film", pending: true }),
      makeRecord("independent", {}),
    ];
    const actual: IAutoMovieCliCandidateRate[] = rateCandidates(records);
    const expected: readonly [
      IAutoMovieCliCandidateRecord.Production,
      IAutoMovieCliCandidateRecord.Commission,
      number | null,
    ][] = [
      ["independent", "motion-hint", 0],
      ["independent", "direct-film", null],
      ["assisted", "motion-hint", 1],
    ];
    assert.equal(actual.length, expected.length);
    for (const [index, [production, commission, rate]] of expected.entries()) {
      const result: IAutoMovieCliCandidateRate = actual[index]!;
      assert.deepEqual(
        [result.production, result.commission],
        [production, commission],
      );
      assert.equal(result.records, 1);
      if (rate === null) assert.equal(result.correctionRate, null);
      else
        assert.ok(
          result.correctionRate !== null &&
          Math.abs(result.correctionRate - rate) <= 1e-12,
        );
    }
  });

  test("counts only decided candidates in the rate and keeps all requests and costs", () => {
    const sample: IAutoMovieCliCandidateRecord[] = [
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
    const [result]: IAutoMovieCliCandidateRate[] = rateCandidates(sample);
    assert.ok(result !== undefined);
    const { correctionRate, ...totals }: IAutoMovieCliCandidateRate = result;
    const expected: Omit<IAutoMovieCliCandidateRate, "correctionRate"> = {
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
    assert.ok(
      correctionRate !== null && Math.abs(correctionRate - 1 / 4) <= 1e-12,
    );
  });
});

interface ICandidateFixture {
  production?: IAutoMovieCliCandidateRecord.Production;
  commission?: IAutoMovieCliCandidateRecord.Commission;
  delaySeconds?: number | null;
  requests?: readonly IAutoMovieCliCandidateRecord.RequestType[];
  pending?: boolean;
  cost?: IAutoMovieCliCandidateRecord.ICost;
}

function makeRecord(
  output: string,
  fixture: ICandidateFixture,
): IAutoMovieCliCandidateRecord {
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
    candidate: delay === null
      ? null
      : { ...makeCandidate(output, presentedAt), cost: fixture.cost ?? null },
    requests: (fixture.requests ?? []).map(
      (
        type: IAutoMovieCliCandidateRecord.RequestType,
      ): IAutoMovieCliCandidateRecord.IRequest => makeRequest(type, presentedAt),
    ),
    reviewedAt: delay === null || fixture.pending === true ? null : REVIEWED,
  };
}

function makeCandidate(
  output: string,
  presentedAt: string,
): IAutoMovieCliCandidateRecord.ICandidate {
  return {
    subject: output,
    file: "media/automovie/" + output + "/videos/film.mp4",
    sha256: "f".repeat(64),
    revision: null,
    presentedAt,
    observed: { mode: "playback", scope: "whole cut at 1x" },
    decision: "Approved for the user",
    unresolved: [],
    cost: null,
  };
}

function makeRequest(
  type: IAutoMovieCliCandidateRecord.RequestType,
  at: string,
): IAutoMovieCliCandidateRecord.IRequest {
  return { type, note: type + " at " + at, at, mark: null };
}
