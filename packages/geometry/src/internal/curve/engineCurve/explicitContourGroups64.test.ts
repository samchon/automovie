import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { explicitContourGroups64 } from "./explicitContourGroups64";
import type {
  IAutoMoviePlanContourSlabs64Ring,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Ring";
import type {
  IAutoMoviePreparedContourEvent64,
} from "../../../geometry/curve/IAutoMoviePreparedContourEvent64";

type Group = IAutoMovieContourLoft64.IInterval["groups"][number];

const ring = (winding: number): IAutoMoviePlanContourSlabs64Ring =>
  ({ winding }) as IAutoMoviePlanContourSlabs64Ring;
const interval = (...groups: Group[]): IAutoMovieContourLoft64.IInterval => ({
  beforeMm: 0,
  afterMm: 10,
  groups,
});
const event = (
  kind: IAutoMovieContourLoft64.IEvent["kind"],
  before: number[],
  after: number[],
  extra: Partial<IAutoMovieContourLoft64.IEvent> = {},
): IAutoMovieContourLoft64.IEvent =>
  ({
    name: kind,
    coordinateMm: 5,
    beforeMm: 0,
    afterMm: 10,
    before,
    after,
    kind,
    regular: true,
    terminal: kind === "saddle" ? null : [0, 5, 0],
    ...extra,
  }) as IAutoMovieContourLoft64.IEvent;
const prepared = (unsupported?: string): IAutoMoviePreparedContourEvent64 =>
  ({ y: 5, ...(unsupported === undefined ? {} : { unsupported }) }) as IAutoMoviePreparedContourEvent64;

describe("explicitContourGroups64", () => {
  const one = [ring(1)];
  const two = [ring(1), ring(1)];

  test("admits one same-winding loop on each side without events", () => {
    assert.deepStrictEqual(
      explicitContourGroups64(interval({ before: [0], after: [0], supported: true, reason: null }), one, one, [], []),
      [{ a: [0], b: [0], critical: [] }],
    );
  });
  test("refuses an ordinary continuation that changes winding", () => {
    const [group] = explicitContourGroups64(
      interval({ before: [0], after: [0], supported: true, reason: null }),
      one,
      [ring(-1)],
      [],
      [],
    );
    assert.equal(group!.unsupported, "Ordinary continuation requires one same-winding loop on each side");
  });
  test("admits a regular saddle matching its declared group", () => {
    const critical = [prepared()];
    const [group] = explicitContourGroups64(
      interval({ before: [0], after: [0, 1], supported: true, reason: null }),
      one,
      two,
      critical,
      [event("saddle", [0], [0, 1])],
    );
    assert.deepStrictEqual(group, { a: [0], b: [0, 1], critical });
  });
  test("refuses an irregular or mismatched critical incidence", () => {
    const groups = explicitContourGroups64(
      interval({ before: [0], after: [0, 1], supported: true, reason: null }),
      one,
      two,
      [prepared()],
      [event("saddle", [0], [0, 1], { regular: false })],
    );
    assert.equal(groups[0]!.unsupported, "Critical incidence is nonregular or differs from the declared group");
  });
  test("checks terminal topology of extrema", () => {
    const minimum = explicitContourGroups64(
      interval({ before: [], after: [0], supported: true, reason: null }),
      one,
      one,
      [prepared()],
      [event("minimum", [], [0])],
    );
    assert.equal(minimum[0]!.unsupported, undefined);
    const open = explicitContourGroups64(
      interval({ before: [], after: [0], supported: true, reason: null }),
      one,
      one,
      [prepared()],
      [event("minimum", [], [0], { terminal: null })],
    );
    assert.equal(open[0]!.unsupported, "Critical event requires unsupported sector or terminal topology");
  });
  test("refuses a cluster of events on one group", () => {
    const groups = explicitContourGroups64(
      interval({ before: [0], after: [0, 1], supported: true, reason: null }),
      one,
      two,
      [prepared(), prepared()],
      [event("saddle", [0], [0, 1]), event("saddle", [0], [0, 1])],
    );
    assert.equal(groups[0]!.unsupported, "Critical clusters require explicit sector topology");
  });
  test("carries the declared or prepared refusal reason", () => {
    const declared = explicitContourGroups64(
      interval({ before: [0], after: [0], supported: false, reason: "declared" }),
      one,
      one,
      [],
      [],
    );
    assert.equal(declared[0]!.unsupported, "declared");
    const preparedReason = explicitContourGroups64(
      interval({ before: [0], after: [0, 1], supported: true, reason: null }),
      one,
      two,
      [prepared("prepared")],
      [event("saddle", [0], [0, 1])],
    );
    assert.equal(preparedReason[0]!.unsupported, "prepared");
  });
  test("keeps an invalid event without incidence as its own diagnostic group", () => {
    const orphan = prepared("orphan");
    const groups = explicitContourGroups64(
      interval({ before: [0], after: [0], supported: true, reason: null }),
      one,
      one,
      [orphan],
      [event("saddle", [], [])],
    );
    assert.deepStrictEqual(groups, [
      { a: [0], b: [0], critical: [] },
      { a: [], b: [], critical: [orphan], unsupported: "orphan" },
    ]);
  });

  test("indexes interval events once instead of scanning all events for every group (NM69)", () => {
    const count: number = 50;
    const rings: IAutoMoviePlanContourSlabs64Ring[] = Array.from(
      { length: count },
      () => ring(1),
    );
    const groupList: Group[] = Array.from({ length: count }, (_: unknown, i: number) => ({
      before: [i],
      after: [i],
      supported: true,
      reason: null,
    }));
    const rawEvents: IAutoMovieContourLoft64.IEvent[] = Array.from(
      { length: count },
      (_: unknown, i: number) =>
        event("saddle", [i], [i], { beforeMm: 100, afterMm: 110 }),
    );
    const criticalList: IAutoMoviePreparedContourEvent64[] = Array.from(
      { length: count },
      () => prepared(),
    );
    let eventReads: number = 0;
    const trackedEvents = new Proxy(rawEvents, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) eventReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const out = explicitContourGroups64(
      interval(...groupList),
      rings,
      rings,
      criticalList,
      trackedEvents,
    );
    assert.equal(out.length, count);
    assert.ok(
      eventReads <= 2 * count,
      `expected <= ${2 * count} event reads, got ${eventReads}`,
    );
  });
});
